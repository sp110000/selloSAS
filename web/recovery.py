"""Disposable browser profiles. Verify encrypted backup, restore and withdrawal."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,tempfile,secrets,json,subprocess
root=Path(__file__).resolve().parent
url=os.environ.get("SITE",(root/'dist/index.html').as_uri())
with sync_playwright() as pw,tempfile.TemporaryDirectory() as t:
 b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=['--no-sandbox'])
 for alg in ('Ed25519','ML-DSA-65'):
  errors=[]
  def open_profile():
   global p
   c=b.new_context(accept_downloads=True)
   p=c.new_page()
   p.set_default_timeout(18000)
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.on('dialog',lambda d:d.accept())
   p.goto(url)
   c.set_offline(True)
   p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
   click('page4');p.select_option('#profile',alg)
   return c
  def click(k):p.locator('[data-action="'+k+'"]').first.click()
  def notice(value):expect(p.locator('#warning')).to_contain_text(value)
  c=open_profile()
  pw1=secrets.token_urlsafe(32)
  p.fill('#password',pw1);p.fill('#confirm',pw1);click('create');notice('Clave creada')
  fp=p.locator('code').first.inner_text()
  with p.expect_download() as ev:click('backup0')
  file=Path(t)/'clave.sello-key'
  ev.value.save_as(file)
  body=json.loads(file.read_text())
  assert set(body)=={'alg','type','token','fp'} and body['fp']==fp and pw1 not in file.read_text()
  c.close()
  c=open_profile()
  def restore(expected=fp,pwd=pw1):
   p.set_input_files('#backup',file);p.fill('#expected',expected);p.fill('#password',pwd);click('restore')
  restore('A'*43);notice('incorrectos')
  restore(pwd=pw1+'x');notice('No se pudo abrir')
  assert p.locator('code').count()==0
  restore();notice('restaurada')
  restore();notice('ya tiene')
  click('page1')
  src=root.parent/'motor/vectors/ejemplo.txt'
  p.set_input_files('#picker',src);p.fill('#password',pw1);click('run')
  with p.expect_download() as ev:click('all')
  sig=Path(t)/'firmado.jws';ev.value.save_as(sig)
  subprocess.run([root.parent/'motor/target/release/sello','verificar',alg,src,sig,fp],check=True,stdout=subprocess.DEVNULL)
  click('page4');click('retire0')
  expect(p.locator('.pill').first).to_contain_text('Retirada')
  restore();notice('retirada')
  p.evaluate("localStorage.setItem('sello1:keys','broken')")
  p.reload();click('page4');notice('dañado')
  p.fill('#password',pw1);p.fill('#confirm',pw1);click('create');notice('dañado')
  assert p.evaluate("localStorage.getItem('sello1:keys')")=='broken'
  assert not errors,errors
  c.close()
  print(alg,'OK')
