"""Carga sintética sin datos reales. Conserva solo métricas."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,zipfile,time,secrets,json
root=Path(__file__).resolve().parent
count=int(os.getenv('BATCH','10000'))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for alg in ('Ed25519','ML-DSA-65'):
  c=b.new_context(offline=True,accept_downloads=True)
  p=c.new_page()
  issues=[]
  p.on('pageerror',lambda e:issues.append(str(e)))
  p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
  p.on('dialog',lambda d:d.accept())
  def click(x):p.locator('[data-action="'+x+'"]').first.click()
  p.goto((root/'dist/index.html').as_uri())
  click('page4');p.select_option('#profile',alg)
  secret=secrets.token_urlsafe(30)
  p.fill('#password',secret);p.fill('#confirm',secret);click('create')
  fp=p.locator('code').first.inner_text()
  click('page1')
  p.evaluate("""n=>{
    const dt=new DataTransfer()
    for(let i=0;i<n;i++)dt.items.add(new File(['SELLO '+i],'archivo'+i+'.txt'))
    document.dispatchEvent(new DragEvent('drop',{dataTransfer:dt}))
  }""",count)
  p.fill('#password',secret)
  start=time.monotonic()
  click('run')
  expect(p.locator('[data-action=all]')).to_be_visible(timeout=600000)
  elapsed=time.monotonic()-start
  with p.expect_download(timeout=60000) as ev:click('all')
  path=ev.value.path()
  with zipfile.ZipFile(path) as z:
   assert len(z.namelist())==count and z.testzip() is None
   assert set(z.namelist())=={f'archivo{i}.txt.sello.jws' for i in range(count)}
  with p.expect_download(timeout=60000) as ev:click('report')
  data=json.loads(ev.value.path().read_bytes())['resultados']
  assert len(data)==count and all(x['status']=='Firmado' and x['fp']==fp for x in data)
  assert len({x['hash'] for x in data})==count
  assert not issues,issues
  print(alg,count,round(elapsed,2),'s',path.stat().st_size,'bytes')
  c.close()
