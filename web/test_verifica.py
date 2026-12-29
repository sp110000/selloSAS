"""Verificación offline de QR, firmas e informes con material desechable."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from tempfile import TemporaryDirectory
from fixtures import generate
import os,hashlib,subprocess,secrets
root=Path(__file__).resolve().parent
with sync_playwright() as pw, TemporaryDirectory() as tmp:
 d=Path(tmp);pwd=generate(d)
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 c=b.new_context(accept_downloads=True)
 p=c.new_page();issues=[]
 p.set_default_timeout(30000)
 p.on('pageerror',lambda e:issues.append(str(e)))
 p.on('dialog',lambda dialog:dialog.accept())
 if os.getenv('SELLO_LIVE')=='1':
  url='https://sello.historiasclinicas.net/'
  response=p.goto(url)
  assert response.status==200 and p.url==url
  assert hashlib.sha256(response.body()).hexdigest()==(root/'release.sha256').read_text().split()[0]
 else:p.goto((root/'dist/index.html').as_uri())
 c.set_offline(True)
 p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
 def click(id):p.locator('[data-action="'+id+'"]').first.click()
 def get(id,name):
  with p.expect_download() as ev:click(id)
  ev.value.save_as(d/name)
  return d/name
 def check_report(id,text):
  path=get(id,'reporte.pdf')
  s=subprocess.check_output(['pdftotext',path,'-']).decode()
  assert text in s and 'Informe sin firma' in s,s
 def select(*files):
  click('page2')
  if p.locator('[data-action=clear]').count():click('clear')
  p.set_input_files('#picker',list(files))
  p.set_input_files('#qrImage',d/'qr.png')
  expect(p.locator('[data-action=clearQR]')).to_be_visible()
 original=d/'archivo.txt';original.write_text('documento')
 for alg in ['Ed25519','ML-DSA-65']:
  click('page4');p.select_option('#profile',alg)
  pw1=secrets.token_urlsafe(24)
  p.fill('#password',pw1);p.fill('#confirm',pw1);click('create')
  expect(p.locator('#warning')).to_contain_text('Clave creada')
  fp=p.locator('code').first.inner_text()
  click('page1')
  if p.locator('[data-action=clear]').count():click('clear')
  p.set_input_files('#picker',original);p.fill('#password',pw1);click('run')
  sig=get('all','archivo.jws');get('qr0','qr.png')
  files=[original] if alg=='Ed25519' else [original,sig]
  select(*files);p.fill('#pin','');click('run')
  expect(p.locator('.pill')).to_contain_text('clave desconocida')
  check_report('print','clave desconocida')
  select(*files);p.fill('#pin',fp);click('run')
  expect(p.locator('.pill')).to_contain_text('Coincide con la clave indicada')
  if alg=='ML-DSA-65':
   sig.write_bytes(b'otra evidencia')
   select(*files);click('run')
   expect(p.locator('.pill')).to_contain_text('no corresponde')
  print('QR OK',alg)
 click('page7')
 p.set_input_files('#pdfFile',d/'base.pdf');p.set_input_files('#pfx',d/'rsa.p12');p.fill('#pdfPass',pwd);click('pdfRun')
 signed=get('pdfSave','firmado.pdf');get('pdfQR','qr.png')
 select(signed);click('run')
 expect(p.locator('#pdfOutput')).to_contain_text('QR de referencia coincidente')
 check_report('pdfPrint','Sin anclaje independiente')
 select(d/'base.pdf');click('run')
 expect(p.locator('#warning')).to_contain_text('no corresponde')
 assert not issues,issues
 print('QR PDF e informes OK')
