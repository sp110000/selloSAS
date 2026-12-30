from concurrent.futures import ThreadPoolExecutor
from tempfile import TemporaryDirectory
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from fixtures import generate
from pdf_validation import Certificate,independent
import os,zipfile,json,hashlib
with TemporaryDirectory() as td, sync_playwright() as pw:
 d=Path(td);pwd=generate(d)
 root=Certificate.load((d/'root.cer').read_bytes())
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 p=browser.new_page();p.set_default_timeout(30000)
 p.goto((Path(__file__).resolve().parent/'dist/index.html').as_uri())
 p.context.set_offline(True);issues=[]
 p.on('pageerror',lambda e:issues.append(str(e)))
 p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
 def click(id):p.locator('[data-action='+id+']').first.click()
 def authorize(key='rsa',password=pwd,ca='root',pause=False):
  p.set_input_files('#bpKey',d/(key+'.p12'))
  p.set_input_files('#bpRoot',d/(ca+'.cer'))
  p.fill('#bpPass',password);p.check('#bpConsent')
  if pause:p.evaluate("()=>{document.querySelector('#bpStart').click();document.querySelector('#bpClose').click()}")
  else:p.click('#bpStart')
  expect(p.locator('#bpClose')).to_be_enabled(timeout=60000)
  assert not p.input_value('#bpPass') and not p.input_value('#bpKey')
  expect(p.locator('#bpStart')).to_be_enabled(timeout=60000)
 def check(files):
  expect(p.locator('#bpZip')).to_be_visible(timeout=60000)
  with p.expect_download() as ev:p.click('#bpZip')
  with zipfile.ZipFile(ev.value.path()) as z,ThreadPoolExecutor(1) as ex:
   info=json.loads(z.read('informe.json'))
   assert info['completo'] and len(info['documentos'])==len(files)
   for src,r in zip(files,info['documentos']):
    data=z.read(r['archivo'])
    if src==original:assert data==partial
    assert data.startswith(src) and hashlib.sha256(data).hexdigest()==r['sha256']
    dest=d/r['archivo'];dest.write_bytes(data)
    ex.submit(independent,dest,1,root).result()
  p.click('#bpClose')
 status=p.locator('#batchPDF [role=status]')
 click('page7');click('pdfBatch')
 src=d/'base.pdf';other=d/'otra.pdf';original=src.read_bytes()
 other.write_bytes(original.replace(b'50 50 re',b'40 40 re'))
 p.set_input_files('#bpDocs',[src,other])
 authorize(password=pwd+'x');expect(status).to_contain_text('PKCS')
 authorize(ca='other');expect(status).to_contain_text('raíz')
 authorize(pause=True);expect(status).to_contain_text('Pausa')
 with p.expect_download() as ev:p.click('#bpPartial')
 with zipfile.ZipFile(ev.value.path()) as z:
  report=json.loads(z.read('informe.json'))
  assert not report['completo'] and report['total']==2 and len(report['documentos'])==1
  partial=z.read('firmado-00001.pdf')
  assert partial.startswith(original)
 authorize('ec');expect(status).to_contain_text('mismo certificado')
 authorize();check([original,other.read_bytes()])
 assert src.read_bytes()==original
 # A failed second input leaves only the verified first document available.
 bad=d/'incorrecto.pdf';bad.write_bytes(b'not a PDF')
 click('pdfBatch');p.set_input_files('#bpDocs',[src,bad])
 authorize()
 expect(status).to_contain_text('Documento 2')
 expect(p.locator('#bpZip')).to_be_hidden()
 with p.expect_download() as ev:p.click('#bpPartial')
 with zipfile.ZipFile(ev.value.path()) as z:
  assert z.namelist()==['firmado-00001.pdf','informe.json']
  assert not json.loads(z.read('informe.json'))['completo']
 p.once('dialog',lambda dialog:dialog.accept());p.click('#bpClose')
 click('page10');p.fill('[data-prop=text]','{{nombre}}');p.keyboard.press('Tab')
 p.set_input_files('#stPdf',src);click('stbatch')
 p.set_input_files('#csv',dict(name='demo.csv',mimeType='text/csv',buffer=b'nombre\nUno\nDos'))
 p.wait_for_selector('#bindings select')
 with p.expect_download() as ev:p.click('#make')
 with zipfile.ZipFile(ev.value.path()) as z:
  copies=[z.read(n) for n in z.namelist() if n.endswith('.pdf')]
 assert len(copies)==2
 p.click('#bpMerge');authorize('ec');check(copies)
 assert not issues,issues
 print('PAdES batch OK')
