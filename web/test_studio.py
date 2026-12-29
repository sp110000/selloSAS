from playwright.sync_api import sync_playwright
from fixtures import generate
from pathlib import Path
from tempfile import TemporaryDirectory
import os
with sync_playwright() as pw, TemporaryDirectory() as td:
 d=Path(td);pwd=generate(d)
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1540,'height':1050});p.set_default_timeout(30000)
 issues=[]
 p.on('pageerror',lambda e:print(e) or issues.append(str(e)))
 p.goto((Path(__file__).resolve().parent/'dist/index.html').as_uri())
 p.context.set_offline(True)
 p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
 def click(k):p.locator('[data-action='+k+']').first.click()
 def get(k):
  try:
   with p.expect_download() as ev:click('st'+k)
   return ev.value.path().read_bytes()
  except:
   print(p.inner_text('#warning'));raise
 click('page10')
 click('sttab1');assert p.locator('.gallery button').count()==40
 click('sttpl1')
 if os.getenv('SHOTS'):
  for i in (0,1,0):
   click('theme'+str(i));p.screenshot(path='/tmp/st'+str(i)+'.png')
 p.fill('[data-prop=text]','MÉDICO Ñ');p.keyboard.press('Tab')
 assert 'MÉDICO Ñ' in get('SVG').decode()
 click('stundo');click('stredo')
 project=get('export');click('stsave')
 p.locator('[data-action^=stread]').first.click();assert get('export')==project
 click('sttab1');click('sttpl7')
 assert get('PNG').startswith(b'\x89PNG')
 print('QR OK')
 p.set_input_files('#stPdf',d/'base.pdf')
 out=get('sign');assert out.startswith(b'%PDF') and len(out)>(d/'base.pdf').stat().st_size
 assert p.eval_on_selector('#pdfFile','e=>e.files[0].size')==len(out)
 from playwright.sync_api import expect
 import subprocess
 p.set_input_files('#pfx',d/'ec.p12');p.fill('#pdfPass',pwd);p.set_input_files('#ca',d/'root.cer')
 click('pdfRun');expect(p.locator('dialog')).to_be_hidden(timeout=40000)
 with p.expect_download() as ev:click('pdfSave')
 signed=d/'signed.pdf';ev.value.save_as(signed)
 assert signed.read_bytes().startswith(out)
 assert b'Signature is Valid' in subprocess.check_output(['pdfsig','-nocert',signed])
 click('page10');p.set_input_files('#stPdf',signed);click('stcopy')
 expect(p.locator('#warning')).to_contain_text('firmas',timeout=20000)
 assert not issues,issues
 print('ESTUDIO PAdES y rechazo de PDF firmado OK')
 import secrets
 p.on('dialog',lambda dialog:dialog.accept() if 'resultados actuales' in dialog.message else dialog.dismiss())
 for alg in ['Ed25519','ML-DSA-65']:
  click('page4');p.select_option('#profile',alg)
  phrase=secrets.token_urlsafe(22)
  p.fill('#password',phrase);p.fill('#confirm',phrase);click('create')
  expect(p.locator('dialog')).to_be_hidden(timeout=40000)
  expect(p.locator('#warning')).to_contain_text('Clave creada',timeout=40000)
  expect(p.locator('code').first).to_be_visible(timeout=30000)
  pin=p.locator('code').first.inner_text()
  click('page10');p.set_input_files('#stPdf',d/'base.pdf')
  copy=d/'copy.pdf';copy.write_bytes(get('jws'))
  p.fill('#password',phrase);click('run')
  expect(p.locator('[data-action=all]').first).to_be_visible(timeout=40000)
  with p.expect_download() as ev:click('all')
  sig=d/'seal.jws';ev.value.save_as(sig)
  subprocess.run([Path(__file__).resolve().parents[1]/'motor/target/release/sello','verificar',alg,copy,sig,pin],check=True)
  print('ESTUDIO',alg,'OK')
 assert not issues,issues
