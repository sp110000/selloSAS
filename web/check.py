from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,os,subprocess,json,secrets
BASE=Path(__file__).resolve().parent
M=BASE.parent/'motor'
url=(BASE/'dist/index.html').as_uri()
with sync_playwright() as pw,tempfile.TemporaryDirectory() as td:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 c=b.new_context(offline=True,viewport={'width':1360,'height':880},accept_downloads=True)
 p=c.new_page()
 p.set_default_timeout(20000)
 issues=[]
 p.on('console',lambda m:print('console',m.text[:160]) if m.type=='error' else None)
 p.on('pageerror',lambda e:issues.append(str(e)))
 p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
 p.on('dialog',lambda d:d.accept())
 def btn(k):p.locator('[data-action="'+k+'"]').first.click()
 def clear():
  if p.locator('[data-action=clear]').count():btn('clear')
 def select(files):
  p.set_input_files('#picker',[str(f) for f in files])
 def wait():
  p.wait_for_selector('dialog',state='hidden',timeout=45000)
  if p.locator('#warning').inner_text():print('notice',p.locator('#warning').inner_text())
  print(p.locator('.content').inner_text()[:270])
 def shot(name):
  if os.getenv('SHOTS'):p.screenshot(path=os.getenv('SHOTS')+'/'+name+'.png',full_page=True)
 p.goto(url);print('load',issues,p.title())
 shot('SELLO_Inicio');btn('theme1');shot('SELLO_Grafito');btn('theme0')
 pins=json.loads((M/'vectors/huellas.json').read_text())
 for alg,fp in pins.items():
  btn('page2');p.select_option('#profile',alg);clear()
  p.fill('#pin',fp)
  select([M/'vectors/ejemplo.txt',M/('vectors/'+alg+'.jws')])
  btn('run');wait()
  assert 'Coincide con la clave indicada' in p.inner_text('body')
  p.locator('summary').first.click()
  shot('SELLO_Verifica')
  btn('page4')
  password=secrets.token_urlsafe(23)
  p.fill('#password',password);p.fill('#confirm',password);btn('create');wait()
  assert p.locator('code').count()>0
  pin=p.locator('code').first.inner_text()
  p.reload()
  btn('page1')
  src=Path(td)/'ejemplo.txt';src.write_text('Ejemplo público de prueba')
  select([src]);p.fill('#password',password+'X');btn('run');wait()
  assert 'No se pudo abrir' in p.inner_text('#warning')
  p.fill('#password',password);btn('run');wait()
  assert 'Firmado' in p.inner_text('body')
  with p.expect_download() as ev:btn('all')
  signed=Path(td)/'evidence.jws'
  ev.value.save_as(signed)
  subprocess.run([M/'target/release/sello','verificar',alg,src,signed,pin],check=True)
  btn('page2');clear();select([src,signed]);btn('run');wait()
  assert 'clave desconocida' in p.inner_text('body')
  btn('page2');p.fill('#pin',fp);btn('run');wait()
  assert 'Huella distinta' in p.inner_text('body')
  with p.expect_download() as rep:btn('report')
  assert src.name not in rep.value.path().read_text()
  src.write_text('Diferente')
  btn('page2');clear();select([src,signed]);btn('run');wait()
  assert 'Archivo diferente' in p.inner_text('body')
  btn('page1')
  clear();another=Path(td)/'segundo.txt';another.write_text('nuevo')
  select([src,another]);p.check('#resume');p.fill('#password',password);btn('run');wait()
  assert p.locator('.pill.ok').count()==2
  with p.expect_download() as ev:btn('all')
  import zipfile
  assert len(zipfile.ZipFile(ev.value.path()).namelist())==2
  p.reload();btn('page1')
  another.write_text('otras')
  select([src,another]);p.check('#resume');p.fill('#password',password);btn('run');wait()
  assert p.locator('.pill').all_inner_texts()==['Recuperado','Firmado']
  btn('page6');btn('purge')
  assert not p.evaluate("Object.keys(localStorage).some(k=>k.includes('checkpoint:'))")
  btn('page3');btn('run');wait()
  assert 'Contenido diferente' in p.inner_text('body')
 btn('page3');clear()
 large=Path(td)/'large.bin'
 with large.open('wb') as f:f.truncate(256*1024*1024)
 select([large,src])
 p.evaluate('''() => { document.querySelector('[data-action=run]').click()
 document.querySelector('[data-action=pause]').click() }''')
 p.wait_for_selector('progress[value="1"]',timeout=45000)
 p.wait_for_timeout(300)
 btn('stop');wait()
 assert 'Cancelado' in p.inner_text('#warning')
 assert 'Sin comparación' in p.inner_text('body')
 p.set_viewport_size({'width':390,'height':844})
 for i in range(11):
  p.select_option('#mobile',index=i)
  assert p.evaluate('document.documentElement.scrollWidth')<=390,i
 print('issues',issues)
 assert not issues
