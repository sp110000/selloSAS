"""Probar la página publicada, con datos públicos y sin credenciales."""
from playwright.sync_api import sync_playwright,expect
import hashlib,json,os,tempfile
from pathlib import Path
root=Path(__file__).resolve().parent
vectors=root.parent/'motor/vectors'
site='https://sello.historiasclinicas.net/'
digest=(root/'release.sha256').read_text().split()[0]
with sync_playwright() as pw,tempfile.TemporaryDirectory() as td:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox'])
 ctx=browser.new_context(accept_downloads=True)
 p=ctx.new_page()
 failures=[]
 p.on('pageerror',lambda e:failures.append(str(e)))
 res=p.goto(site)
 assert res.status==200 and p.url==site
 assert hashlib.sha256(res.body()).hexdigest()==digest
 with p.expect_download() as ev:p.locator('a.offline').click()
 assert hashlib.sha256(ev.value.path().read_bytes()).hexdigest()==digest
 ctx.set_offline(True)
 p.on('request',lambda r:failures.append(r.url) if r.url.startswith('http') else None)
 for alg,fp in json.loads((vectors/'huellas.json').read_text()).items():
  p.locator('[data-action=page2]').first.click()
  p.select_option('#profile',alg)
  if p.locator('[data-action=clear]').count():p.locator('[data-action=clear]').click()
  p.fill('#pin',fp)
  p.set_input_files('#picker',[vectors/'ejemplo.txt',vectors/(alg+'.jws')])
  p.locator('[data-action=run]').click()
  expect(p.locator('.pill')).to_have_text('Coincide con la clave indicada',timeout=20000)
  print(alg,'ok')
 assert not failures,failures
 print(res.status,digest)
