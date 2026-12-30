"""Inventario firmado. Emisor y receptor en perfiles separados y sin red."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from tempfile import TemporaryDirectory
import json,os,secrets,shutil,subprocess,zipfile
root=Path(__file__).resolve().parent
INV='SELLO-inventario.json'
with sync_playwright() as pw,TemporaryDirectory() as tmp:
 d=Path(tmp);issues=[]
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 def start():
  p=b.new_context(offline=True,accept_downloads=True).new_page();p.set_default_timeout(20000)
  p.on('pageerror',lambda e:issues.append(str(e)))
  p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
  p.on('dialog',lambda x:x.accept())
  p.goto((root/'dist/index.html').as_uri());return p
 def click(p,id):p.locator('[data-action='+id+']').first.click()
 def pick(p,n,files,alg):
  click(p,'page'+str(n));p.select_option('#profile',alg)
  if p.locator('[data-action=clear]').count():click(p,'clear')
  p.set_input_files('#picker',files)
 def run(p):
  click(p,'run');expect(p.locator('dialog')).to_be_hidden(timeout=40000)
 def pills(p):return p.locator('.content .pill').all_inner_texts()
 src=d/'src';src.mkdir()
 a,z,n=src/'acta.txt',src/'anexo ñ.bin',src/'nota.txt'
 a.write_text('acta');z.write_bytes(os.urandom(1100000));n.write_text('')
 sender,receiver=start(),start()
 for alg in ['Ed25519','ML-DSA-65']:
  phrase=secrets.token_urlsafe(24)
  click(sender,'page4');sender.select_option('#profile',alg)
  sender.fill('#password',phrase);sender.fill('#confirm',phrase);click(sender,'create')
  expect(sender.locator('#warning')).to_contain_text('Clave creada',timeout=30000)
  pin=sender.locator('code').first.inner_text()
  def sign(ref,files,dest):
   pick(sender,1,files,alg);sender.check('#inventory');sender.fill('#ref',ref)
   sender.fill('#password',phrase);run(sender)
   assert pills(sender)[-1]=='Inventario firmado',pills(sender)
   with sender.expect_download() as ev:click(sender,'all')
   dest.mkdir()
   with zipfile.ZipFile(ev.value.path()) as f:f.extractall(dest)
  out=d/alg;sign('Folio <7>',[a,z,n],out)
  data=json.loads((out/INV).read_text())
  assert data['ref']=='Folio <7>' and len(data['files'])==3
  inv=[out/INV,out/(INV+'.sello.jws')];sigs=[out/(f.name+'.sello.jws') for f in (a,z,n)]
  def check(files,key=pin):
   pick(receiver,2,files,alg);receiver.fill('#pin',key);run(receiver)
   return pills(receiver),receiver.inner_text('#warning')
  got,_=check(inv+[a,z,n]);assert got[0]=='Conjunto completo · 3 de 3' and got[1:]==['Incluido en el inventario']*3,got
  assert receiver.locator('.pill.ok').count()==4 and 'Folio <7>' in receiver.inner_text('.content')
  got,_=check(inv+sigs+[a,z,n]);assert got[0]=='Conjunto completo · 3 de 3',got
  got,_=check(inv+[a,z,n],'');assert 'clave desconocida' in got[0] and not receiver.locator('.pill.ok').count()
  # Whole pair omitted, and only the original omitted.
  for files in (inv+[a,n],inv+sigs+[a,n]):
   got,msg=check(files);assert 'diferencias · 2 de 3' in got[0] and got[-1]=='Falta' and 'Faltan 1' in msg,got
  with receiver.expect_download() as ev:click(receiver,'report')
  report=ev.value.path().read_text();assert z.name not in report and 'Folio' not in report and 'ausente' in report
  got,msg=check(inv);assert got.count('Falta')==3
  native=os.getenv('SELLO_NATIVE')
  def cross(files,code,key=pin):
   # The Rust engine reviews the same delivery as a folder.
   box=Path(tmp)/secrets.token_hex(6);box.mkdir()
   for f in files:shutil.copy(f,box/f.name)
   r=subprocess.run([native,'inventario',alg,box,*([key] if key else [])],capture_output=True)
   assert r.returncode==code,(r.returncode,r.stdout,r.stderr)
   return json.loads(r.stdout) if r.stdout else {}
  bad=d/(alg+'-bad');bad.mkdir()
  changed=bad/a.name;changed.write_text('actb')
  extra=bad/'intruso.txt';extra.write_text('x')
  renamed=bad/'otro.bin';renamed.write_bytes(z.read_bytes())
  got,msg=check(inv+[changed,renamed,n,extra])
  assert got[1:]==['Distinto del inventario','Incluido con otro nombre','Incluido en el inventario','No figura en el inventario'],got
  assert z.name in receiver.inner_text('.content') and 'Distintos 1' in msg
  if native:
   assert cross(inv+sigs+[a,z,n],0)['referencia']=='Folio <7>'
   cross(inv+[a,z,n],2,'')
   assert cross(inv+sigs+[a,n],3)['faltan'][0]['archivo']==z.name
   v=cross(inv+[changed,renamed,n,extra],3)
   assert (v['incluidos'],v['distintos'],v['ajenos'],v['faltan'])==(1,[a.name],[extra.name],[])
   assert v['renombrados']==[{'archivo':'otro.bin','inventario':z.name}]
   swapped=bad/(n.name+'.sello.jws');swapped.write_bytes(sigs[0].read_bytes())
   assert cross(inv+[a,z,n,swapped],3)['firmas_rechazadas']==[n.name]
   assert cross(inv+[a,z,n],2,'A'*43)['conjunto']=='sin evaluar'
  # An altered or unsigned inventory, or another issuer, never reaches the content.
  fake=bad/INV;fake.write_text((out/INV).read_text().replace('nota','nata'))
  if native:assert cross([fake,inv[1],a,z,n],3)['conjunto']=='sin evaluar'
  got,msg=check([fake,inv[1],a,z,n]);assert got==['Archivo diferente'] and 'No se aceptó' in msg
  got,msg=check(inv+[a,z,n],'A'*43);assert got==['Huella distinta de la indicada'] and 'No se aceptó' in msg
  _,msg=check([inv[0],a,z,n]);assert 'Falta la firma del inventario' in msg
  # Correctly signed but not a valid inventory.
  odd=bad/'odd';odd.mkdir();(odd/INV).write_text(json.dumps(data))
  pick(sender,1,[odd/INV],alg);sender.uncheck('#inventory');sender.fill('#password',phrase);run(sender)
  with sender.expect_download() as ev:click(sender,'all')
  ev.value.save_as(odd/(INV+'.sello.jws'))
  got,msg=check([odd/INV,odd/(INV+'.sello.jws'),a,z,n])
  if native:cross([odd/INV,odd/(INV+'.sello.jws'),a,z,n],1)
  assert got==['Revisión interrumpida'] and 'incompatible' in msg,(got,msg)
  pick(sender,1,[odd/INV],alg);sender.check('#inventory');sender.fill('#password',phrase);click(sender,'run')
  expect(sender.locator('#warning')).to_contain_text('reservados')
  print('INVENTARIO',alg,'OK')
 for page in (1,2):
  pick(receiver,page,inv+[a],alg) if page==2 else pick(sender,1,[a],alg)
 for p in (sender,receiver):
  p.set_viewport_size({'width':390,'height':844});assert p.evaluate('document.documentElement.scrollWidth')<=390
 if os.getenv('SHOTS'):
  sender.set_viewport_size({'width':1360,'height':1000});sender.screenshot(path=os.getenv('SHOTS')+'/sign.png',full_page=True)
  receiver.set_viewport_size({'width':1360,'height':1000});check(inv+[changed,renamed,extra]);receiver.screenshot(path=os.getenv('SHOTS')+'/check.png',full_page=True)
 assert not issues,issues
 print('INVENTARIO sin red, omisiones, alteraciones, nombres y emisores OK · motor nativo '+('cotejado' if os.getenv('SELLO_NATIVE') else 'no solicitado'))
