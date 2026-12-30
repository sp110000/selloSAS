from tempfile import TemporaryDirectory
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from fixtures import generate
from live_check import open_release
import os,zipfile,json,secrets
root=Path(__file__).resolve().parent
with TemporaryDirectory() as td,sync_playwright() as pw:
 d=Path(td);pwd=generate(d);secret=secrets.token_urlsafe(25)
 issues=[]
 def launch():
  global ctx,p
  ctx=pw.chromium.launch_persistent_context(str(d/'profile'),executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
  p=ctx.pages[0];p.set_default_timeout(30000)
  if os.getenv('SELLO_LIVE')=='1':
   open_release(p,'https://sello.historiasclinicas.net/',(root/'release.sha256').read_text().split()[0])
  else:p.goto((root/'dist/index.html').as_uri())
  ctx.set_offline(True)
  p.on('pageerror',lambda e:issues.append(str(e)))
  p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
 def click(id):p.locator('[data-action='+id+']').first.click()
 def batch():
  click('page7');click('pdfBatch');p.click('#bpStorage summary')
 def recover():
  p.fill('#bpVault',secret);p.click('#bpRestore')
  expect(p.locator('#bpState')).to_contain_text('Recuperación cifrada activa')
  assert all(not p.input_value('#bp'+k) for k in ['Pass','Key','Root','Vault'])
 def sign(name,pause=False):
  p.set_input_files('#bpKey',d/(name+'.p12'));p.set_input_files('#bpRoot',d/'root.cer')
  p.fill('#bpPass',pwd);p.check('#bpConsent')
  if pause:p.evaluate("()=>{document.querySelector('#bpStart').click();document.querySelector('#bpClose').click()}")
  else:p.click('#bpStart')
 def download(button):
  with p.expect_download() as ev:p.click(button)
  with zipfile.ZipFile(ev.value.path()) as z:return {f:z.read(f) for f in z.namelist()}
 launch();click('page9');click('custTabCreate');p.fill('#vWho','Piloto')
 p.fill('#vPass',secret);p.fill('#vConfirm',secret);click('custCreate')
 expect(p.locator('#vStatus')).to_contain_text('Registro abierto')
 batch();a=d/'base.pdf';b=d/'privado.pdf';b.write_bytes(a.read_bytes().replace(b'50 50 re',b'41 41 re'))
 p.set_input_files('#bpDocs',[a,b]);p.fill('#bpVault',secret);p.click('#bpEnable')
 expect(p.locator('#bpState')).to_contain_text('0 de 2')
 sign('rsa',True);expect(p.locator('#batchPDF [role=status]')).to_contain_text('Pausa')
 partial=download('#bpPartial')
 ctx.close();launch();batch()
 p.fill('#bpVault',secret+'x');p.click('#bpRestore')
 expect(p.locator('#batchPDF [role=status]')).to_contain_text('No se pudo')
 recover();expect(p.locator('#bpState')).to_contain_text('1 de 2')
 sign('ec');expect(p.locator('#batchPDF [role=status]')).to_contain_text('mismo certificado')
 sign('rsa');full=download('#bpZip')
 assert full['firmado-00001.pdf']==partial['firmado-00001.pdf']
 assert full['firmado-00002.pdf'].startswith(b.read_bytes())
 assert json.loads(full['informe.json'])['completo']
 ctx.close();launch();batch();recover()
 final=download('#bpZip');assert final==full
 p.once('dialog',lambda dialog:dialog.accept());p.click('#bpDelete')
 expect(p.locator('#bpState')).to_contain_text('Avance eliminado')
 p.click('#bpClose');batch();p.fill('#bpVault',secret);p.click('#bpRestore')
 expect(p.locator('#batchPDF [role=status]')).to_contain_text('No hay un lote')
 ctx.close();assert not issues,issues
 print('SESSION OK · 3 aperturas, certificado, recuperación exacta, eliminación, sin solicitudes HTTP durante operaciones')
