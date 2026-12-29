"""Pruebas de firma sobre una PKI sintética en navegador sin red."""
from playwright.sync_api import sync_playwright,expect
from fixtures import generate
from pathlib import Path
from tempfile import TemporaryDirectory
import os,subprocess,json,hashlib
from pyhanko.pdf_utils.reader import PdfFileReader
from pyhanko.sign.validation import validate_pdf_signature
from pyhanko_certvalidator import ValidationContext
from asn1crypto.x509 import Certificate

def independent(path,n):
 with path.open('rb') as stream:
  signatures=PdfFileReader(stream).embedded_signatures
  assert len(signatures)==n
  for sig in signatures:
   assert sig.sig_object['/SubFilter']=='/ETSI.CAdES.detached'
   assert '/M' in sig.sig_object
   attrs=[a['type'].native for a in sig.signer_info['signed_attrs']]
   assert 'signing_certificate_v2' in attrs and 'signing_time' not in attrs
   status=validate_pdf_signature(sig,signer_validation_context=ValidationContext(trust_roots=[root],allow_fetching=False))
   print(status.summary())
   assert status.bottom_line and status.intact and status.valid and status.trusted
  assert status.coverage.name=='ENTIRE_FILE'
 out=subprocess.run(['pdfsig','-nocert',path],capture_output=True,check=True).stdout
 assert out.count(b'Signature is Valid')==n
 print('pdfsig',n)

with TemporaryDirectory() as tmp,sync_playwright() as pw:
 d=Path(tmp);pwd=generate(d);root=Certificate.load((d/'root.cer').read_bytes())
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 site=os.getenv('SELLO_LIVE')=='1'
 c=browser.new_context(offline=not site,accept_downloads=True)
 p=c.new_page();issues=[]
 p.on('pageerror',lambda e:issues.append(str(e)))
 p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
 p.on('console',lambda m: print(m.text[:160]) if m.type=='error' else None)
 p.set_default_timeout(15000)
 def click(k):p.locator('[data-action="'+k+'"]').first.click()
 directory=Path(__file__).resolve().parent
 if site:
  url='https://sello.historiasclinicas.net/'
  response=p.goto(url)
  assert response.status==200 and p.url==url
  assert hashlib.sha256(response.body()).hexdigest()==(directory/'release.sha256').read_text().split()[0]
  c.set_offline(True)
  assert issues==[url],issues
  issues.clear()
 else:p.goto((directory/'dist/index.html').as_uri())
 click('page7')
 def run(src,key=None,ca='root',visible=False,password=pwd,fail=False):
  p.select_option('#pdfMode','sign' if key else 'verify')
  p.set_input_files('#pdfFile',d/src);p.set_input_files('#ca',d/(ca+'.cer') if ca else [])
  if key:
   p.set_input_files('#pfx',d/(key+'.p12'));p.fill('#pdfPass',password);p.set_checked('#visible',visible)
  click('pdfRun')
  expect(p.locator('dialog')).to_be_hidden(timeout=40000)
  warning=p.inner_text('#warning')
  print(src,key,ca,warning or p.inner_text('#pdfOutput')[:75])
  assert not p.input_value('#pdfPass') and not p.input_value('#pfx')
  if fail:
   if key=='expired':assert 'vencido' in warning
   if ca=='other':assert 'raíz' in warning
   assert warning and p.locator('[data-action=pdfSave]').count()==0
   return
  assert not warning and not issues,issues
  with p.expect_download() as ev:click('pdfReport')
  result=json.loads(ev.value.path().read_bytes())
  if key:
   with p.expect_download() as ev:click('pdfSave')
   dest=d/(key+'.pdf');ev.value.save_as(dest)
   assert dest.read_bytes().startswith((d/src).read_bytes())
   from concurrent.futures import ThreadPoolExecutor
   with ThreadPoolExecutor(1) as ex:ex.submit(independent,dest,len(result["records"])).result()
  return result
 assert not run('base.pdf')['records']
 run('base.pdf','rsa',visible=True)
 assert b'SELLO' in subprocess.check_output(['pdftotext',d/'rsa.pdf','-'])
 assert len(run('rsa.pdf','ec')['records'])==2
 assert all(r['trust'].startswith('Cadena hasta') for r in run('ec.pdf')['records'])
 assert all(r['trust'].startswith('Sin anclaje') for r in run('ec.pdf',ca=None)['records'])
 assert all(r['trust']=='Cadena no validada' for r in run('ec.pdf',ca='other')['records'])
 run('base.pdf','rsa',password=pwd+'X',fail=True)
 run('base.pdf','expired',fail=True)
 run('base.pdf','rsa',ca='other',fail=True)
 run('rsa.pdf','ec',visible=True,fail=True)
 data=(d/'ec.pdf').read_bytes()
 assert b'50 50 re' in data
 (d/'changed.pdf').write_bytes(data.replace(b'50 50 re',b'51 50 re',1))
 run('changed.pdf',fail=True)
 (d/'extra.pdf').write_bytes(data+b'\n% posterior\n')
 assert not run('extra.pdf')['covered']
 run('extra.pdf','ec',fail=True)
 (d/'broken.pdf').write_bytes(b'bad')
 run('broken.pdf',fail=True)
 assert not issues,issues
 print('PAdES OK')
