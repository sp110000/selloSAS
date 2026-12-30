from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from tempfile import TemporaryDirectory
from fixtures import generate
import os,subprocess
with sync_playwright() as pw, TemporaryDirectory() as tmp:
 d=Path(tmp);generate(d)
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1360,'height':920});p.set_default_timeout(15000)
 p.goto((Path(__file__).resolve().parent/'dist/index.html').as_uri())
 p.context.set_offline(True)
 issues=[]
 p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
 p.on('pageerror',lambda e:issues.append(str(e)))
 def click(id):p.locator("[data-action="+id+"]").first.click()
 import zipfile,hashlib,json
 source=d/'base.pdf';original=source.read_bytes()
 click('page10')
 p.fill('[data-prop=text]','{{nombre}}');p.keyboard.press('Tab')
 click('stpick5');p.fill('[data-prop=text]','{{folio}}');p.keyboard.press('Tab')
 p.set_input_files('#stPdf',source)
 click('stcopy');expect(p.locator('#warning')).to_contain_text('Completa')
 click('stbatch')
 def upload(text):
  p.set_input_files('#csv',dict(name='local.csv',mimeType='text/csv',buffer=text.encode()))
 status=p.locator('#merge [role=status]')
 upload('nombre,nombre\n1,2')
 expect(status).to_contain_text('únicos')
 upload('nombre,folio\nÁngela,001\nLuis,')
 expect(status).to_contain_text('2 registros')
 p.click('#make');expect(status).to_contain_text('Registro 2')
 upload('\ufeffnombre;folio\r\n"Muñoz; A";001\r\n"María ""M""";002')
 expect(status).to_contain_text('2 registros')
 p.click('#showRow');p.wait_for_selector('#proofSeal canvas')
 with p.expect_download(timeout=45000) as ev:p.click('#make')
 with zipfile.ZipFile(ev.value.path()) as z:
  records=json.loads(z.read('informe.json'))['documentos']
  assert len(records)==2
  images=[]
  for r in records:
   pdf=z.read(r['archivo'])
   assert hashlib.sha256(pdf).hexdigest()==r['sha256']
   dest=d/r['archivo'];dest.write_bytes(pdf)
   images.append(subprocess.check_output(['pdftoppm','-singlefile','-r','72',dest]))
  assert images[0]!=images[1]
 p.click('#protect')
 expect(p.locator('main')).to_contain_text('2 seleccionados')
 assert source.read_bytes()==original and not issues,issues
 print('CSV OK')
 import secrets
 p.on('dialog',lambda x:x.accept() if 'resultados actuales' in x.message else x.dismiss())
 for alg in ['Ed25519','ML-DSA-65']:
  click('page4');p.select_option('#profile',alg)
  phrase=secrets.token_urlsafe(22)
  p.fill('#password',phrase);p.fill('#confirm',phrase);click('create')
  expect(p.locator('#warning')).to_contain_text('Clave creada',timeout=30000)
  pin=p.locator('code').first.inner_text()
  click('page1')
  docs=[d/r['archivo'] for r in records]
  if alg=='ML-DSA-65':
   if p.locator('[data-action=clear]').count():click('clear')
   p.set_input_files('#picker',docs)
  p.fill('#password',phrase);click('run')
  with p.expect_download(timeout=45000) as ev:click('all')
  files=list(docs)
  with zipfile.ZipFile(ev.value.path()) as z:
   for doc in docs:
    sig=d/(doc.name+'.sello.jws')
    sig.write_bytes(z.read(sig.name));files.append(sig)
  click('page2')
  if p.locator('[data-action=clear]').count():click('clear')
  p.set_input_files('#picker',files);p.fill('#pin',pin);click('run')
  expect(p.locator('.pill').filter(has_text='Coincide con la clave indicada')).to_have_count(2,timeout=30000)
  print('CSV',alg,'OK')
 assert not issues,issues
