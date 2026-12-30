"""Directorio local de emisores aprobados, con los vectores públicos y sin red."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json,os,secrets,tempfile
root=Path(__file__).resolve().parent
V=root.parent/'motor/vectors'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 ctx=b.new_context(offline=True,accept_downloads=True);p=ctx.new_page();p.set_default_timeout(20000);issues=[]
 p.on('pageerror',lambda e:issues.append(str(e)))
 p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
 p.on('dialog',lambda d:d.accept())
 url=(root/'dist/index.html').as_uri();p.goto(url)
 def click(i):p.locator('[data-action='+i+']').first.click()
 def warn(t):expect(p.locator('#warning')).to_contain_text(t)
 def add(alg,fp,name='Archivo <central>',via='Llamada oficial',ok=True):
  click('page4');p.select_option('#profile',alg)
  p.fill('#tName',name);p.fill('#tFp',fp);p.fill('#tVia',via)
  if ok:p.check('#tOk')
  click('trustAdd')
 def check(alg,files,pin=''):
  click('page2');p.select_option('#profile',alg)
  if p.locator('[data-action=clear]').count():click('clear')
  p.set_input_files('#picker',files);p.fill('#pin',pin);click('run')
  expect(p.locator('dialog')).to_be_hidden(timeout=30000)
  return p.locator('.content .pill').all_inner_texts()
 pins=json.loads((V/'huellas.json').read_text());sets=json.loads((V/'inventario/huellas.json').read_text())
 for alg,other in (('Ed25519','ML-DSA-65'),('ML-DSA-65','Ed25519')):
  pair=[V/'ejemplo.txt',V/(alg+'.jws')];fp=pins[alg]
  assert check(alg,pair)==['Coincide · clave desconocida']
  add(alg,fp,ok=False);warn('vía independiente')
  add(alg,fp[:-1]);warn('43 caracteres')
  add(alg,fp,name=' ');warn('Indica el nombre')
  add(alg,fp,name='Archivo\u202e');warn('Indica el nombre')
  # The same fingerprint approved for another profile does not count.
  add(other,fp);warn('Emisor aprobado');assert check(alg,pair)==['Coincide · clave desconocida']
  add(alg,fp);warn('Emisor aprobado');add(alg,fp);warn('ya está aprobada')
  p.reload()
  assert check(alg,pair)==['Coincide · emisor aprobado'] and 'Archivo <central>' in p.inner_text('.content')
  with p.expect_download() as ev:click('report')
  report=ev.value.path().read_text();assert 'central' not in report and '"directorio": "aprobado"' in report
  # A typed fingerprint always takes precedence. Different bytes are never approved.
  assert check(alg,pair,'A'*43)==['Huella distinta de la indicada']
  assert check(alg,pair,fp)==['Coincide con la clave indicada']
  assert check(alg,[V/'huellas.json',pair[1]])==['Archivo diferente'] and not p.locator('.pill.ok').count()
  box=sorted(f for f in (V/'inventario'/alg).iterdir())
  assert 'clave desconocida' in check(alg,box)[0]
  add(alg,sets[alg],name='Remitente');got=check(alg,box)
  assert got==['Conjunto completo · 2 de 2','Incluido en el inventario','Incluido en el inventario'] and p.locator('.pill.ok').count()==3,got
  # Newest entry first. Retired issuers are refused even when typed.
  for name in ('Remitente','Archivo'):
   click('page4')
   p.locator('.section').filter(has=p.locator('h3',has_text=name)).filter(has=p.locator('p',has_text=alg)).locator('[data-action^=trustDrop]').first.click()
   warn('Confianza retirada')
  for pin in ('',fp):assert check(alg,pair,pin)==['Coincide · emisor retirado de tu directorio'] and p.locator('.pill.bad').count()==1
  for pin in ('',sets[alg]):
   assert check(alg,box,pin)==['Coincide · emisor retirado de tu directorio'];warn('No se aceptó')
  add(alg,fp);warn('Emisor aprobado');assert check(alg,pair)==['Coincide · emisor aprobado']
  print('DIRECTORIO',alg,'OK')
 # An institution signs its directory. A colleague imports it without a server.
 with tempfile.TemporaryDirectory() as td:
  d=Path(td);main=p
  click('page4');p.select_option('#profile','Ed25519')
  phrase=secrets.token_urlsafe(24);p.fill('#password',phrase);p.fill('#confirm',phrase);click('create');warn('Clave creada')
  own=p.locator('code').first.inner_text()
  def publish(name):
   box=d/name;box.mkdir();doc=box/'SELLO-emisores.json'
   click('page4');p.locator('summary',has_text='Compartir').click()
   with p.expect_download() as ev:click('trustExport')
   ev.value.save_as(doc)
   return box,sign(doc)
  def sign(doc):
   click('page1');p.select_option('#profile','Ed25519')
   if p.locator('[data-action=clear]').count():click('clear')
   p.set_input_files('#picker',doc);p.fill('#password',phrase);click('run')
   with p.expect_download() as ev:click('all')
   sig=Path(str(doc)+'.sello.jws');ev.value.save_as(sig);return [doc,sig]
  _,first=publish('uno')
  click('page4');p.locator('.section').filter(has=p.locator('h3',has_text='Archivo')).filter(has=p.locator('p',has_text='ML-DSA-65')).locator('[data-action^=trustDrop]').first.click();warn('retirada')
  _,second=publish('dos')
  listed=json.loads(second[0].read_text())['issuers'];active=sum(not e['retired'] for e in listed)
  odd=d/'odd';odd.mkdir();o=odd/'SELLO-emisores.json';o.write_text(second[0].read_text()+' ');odd_pair=sign(o)
  p=b.new_context(offline=True).new_page();p.set_default_timeout(20000);p.on('pageerror',lambda e:issues.append(str(e)));p.on('dialog',lambda x:x.accept());p.goto(url)
  def bring(files,signer=own):
   click('page4');p.select_option('#profile','Ed25519');p.locator('summary',has_text='Compartir').click()
   p.set_input_files('#tFiles',files);p.fill('#tSigner',signer);click('trustImport')
  stored=lambda:p.evaluate("localStorage.getItem('sello1:trust')")
  bring(second[:1]);warn('su firma .jws')
  bring(second,'');warn('huella completa')
  bring(second,'A'*43);warn('Huella distinta')
  bring([second[0],first[1]]);warn('Archivo diferente')
  bring(odd_pair);warn('incompatible')
  assert stored() is None
  bring(second);warn('Directorio importado · %d aprobados · %d retirados'%(active,len(listed)-active))
  saved=stored();assert 'Directorio firmado '+own[:8] in saved
  # Replaying the older directory does not restore the retired issuer.
  bring(first);warn('0 aprobados · 0 retirados');assert stored()==saved
  assert check('Ed25519',[V/'ejemplo.txt',V/'Ed25519.jws'])==['Coincide · emisor aprobado']
  if os.getenv('SHOTS'):
   click('page4');p.locator('summary',has_text='Compartir').click();p.screenshot(path=os.getenv('SHOTS')+'/share.png',full_page=True)
  p=main;click('page4')
 # Two tabs keep both additions. Damage is reported and never overwritten.
 q=ctx.new_page();q.goto(url);q.locator('[data-action=page4]').first.click()
 add('Ed25519','B'*42+'A',name='Uno');warn('Emisor aprobado')
 q.select_option('#profile','Ed25519');q.fill('#tName','Dos');q.fill('#tFp','C'*42+'A');q.fill('#tVia','Visita');q.check('#tOk');q.locator('[data-action=trustAdd]').click()
 expect(q.locator('#warning')).to_contain_text('Emisor aprobado')
 names=[e['name'] for e in json.loads(p.evaluate("localStorage.getItem('sello1:trust')"))];assert {'Uno','Dos'}<=set(names)
 p.set_viewport_size({'width':390,'height':844})
 p.select_option('#mobile',label='Identidad');assert p.evaluate('document.documentElement.scrollWidth')<=390
 p.set_viewport_size({'width':1360,'height':1000})
 if os.getenv('SHOTS'):p.screenshot(path=os.getenv('SHOTS')+'/trust.png',full_page=True)
 p.evaluate("localStorage.setItem('sello1:trust','[{}]')")
 click('page4');assert 'está dañado' in p.inner_text('.content') and not p.locator('#tFp').count()
 assert check('Ed25519',[V/'ejemplo.txt',V/'Ed25519.jws'])==['Coincide · clave desconocida'];warn('está dañado')
 assert p.evaluate("localStorage.getItem('sello1:trust')")=='[{}]'
 assert not issues,issues
 print('DIRECTORIO sin red, retirada, pestañas, precedencia y daño OK')
