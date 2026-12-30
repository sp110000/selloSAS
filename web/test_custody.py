"""Bóvedas desechables en dos perfiles aislados y sin red durante las operaciones."""
from live_check import open_release
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from tempfile import TemporaryDirectory
import os,secrets
root=Path(__file__).resolve().parent
with sync_playwright() as pw, TemporaryDirectory() as tmp:
 d=Path(tmp)
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--no-sandbox"])
 def click(id):p.locator('[data-action="'+id+'"]').first.click()
 def get(id,name):
  with p.expect_download() as ev:click(id)
  ev.value.save_as(d/name)
  return d/name
 def start():
  c=b.new_context(accept_downloads=True)
  p=c.new_page();p.set_default_timeout(30000)
  p.on('pageerror',lambda e:issues.append(str(e)))
  if os.getenv('SELLO_LIVE')=='1':
   open_release(p,'https://sello.historiasclinicas.net/',(root/'release.sha256').read_text().split()[0])
  else:p.goto((root/'dist/index.html').as_uri())
  c.set_offline(True)
  p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
  p.locator('[data-action=page9]').click()
  return c,p
 def op(id,phrase):
  click('cust'+id)
  expect(p.locator('#vStatus')).to_contain_text(phrase,timeout=15000)
 def fill(id,s):p.fill('#v'+id,s)
 def file(f):p.set_input_files('#vFile',f)
 def code(label):return p.locator('#custody p').filter(has_text=label).locator('code').first.inner_text()
 def detail(seq):p.locator('summary').filter(has_text='#'+str(seq)+' ·').first.click()
 issues=[]
 c,p=start()
 password=secrets.token_urlsafe(25)
 click('custTabCreate');fill('Who','Custodio de prueba')
 fill('Pass',password);fill('Confirm',password);op('Create','Registro abierto')
 pin=code('Huella pública');first=code('Control actual')
 a=d/'primero.bin';a.write_bytes(b'contenido privado de ensayo'+os.urandom(1048579))
 z=d/'segundo.bin';z.write_bytes(b'')
 file(a);fill('Date','2090-01-01');fill('Note','<prueba>');op('Add','Versión guardada')
 p.select_option('#vDoc',index=1);file(z);op('Add','Versión guardada')
 assert '1 documento · 2 versiones' in p.inner_text('#custody')
 detail(2);fill('Until2','2089-01-01');op('Extend2','Solo se puede')
 fill('Until2','2091-01-01');op('Extend2','Plazo ampliado')
 # Several files enter in one operation, or none of them does.
 many=[dict(name='lote-%d.txt'%i,mimeType='text/plain',buffer=b'x'*i) for i in range(3)]
 before=code('Control actual')
 p.select_option('#vDoc',index=1);p.set_input_files('#vFile',many);op('Add','un solo archivo')
 p.select_option('#vDoc',index=0);fill('Date','2001-01-01');op('Add','ya pasó')
 assert code('Control actual')==before
 fill('Date','');fill('Note','Envío 12');op('Add','3 documentos guardados')
 assert '4 documentos · 5 versiones' in p.inner_text('#custody') and code('Control actual')!=before
 click('page0');click('page9')
 fill('Pass',password+'x');op('Open','No se pudo')
 fill('Pass',password);fill('Tip',first);op('Open','no coincide')
 fill('Pass',password);fill('Tip','');op('Open','Registro abierto')
 op('Check','5 versiones')
 detail(3);assert get('custGet3','empty').read_bytes()==b''
 backup=get('custBackup','backup')
 raw=backup.read_bytes()
 assert b'primero.bin' not in raw and b'contenido privado de ensayo' not in raw
 tip=get('custControl','control').read_text()
 assert len(tip)==43 and tip==code('Control actual')
 log=get('custLog','audit').read_bytes()
 click('custLock');click('custTabAudit')
 file(d/'audit');fill('Pin',first);op('Audit','no coincide')
 bad=d/'bad';bad.write_bytes(log[:len(log)//2]+b'!'+log[len(log)//2+1:])
 fill('Pin',pin);file(bad);op('Audit','No se pudo')
 file(d/'audit');fill('Tip',tip);op('Audit','es el último evento')
 # An earlier checkpoint proves that the history it covered is intact.
 file(d/'audit');fill('Pin',pin);fill('Tip',first);op('Audit','Continúa sin cambios el historial hasta el evento 1. Hay')
 file(d/'audit');fill('Pin',pin);fill('Tip','A'*43);op('Audit','no aparece en este registro')
 file(d/'audit');fill('Pin',pin);fill('Tip','');op('Audit','no se sabe si faltan eventos finales')
 assert p.locator('#custody').text_content().count('Envío 12')==3
 assert '2091-01-01' in p.locator('#custody').text_content()
 click('custTabRestore');file(backup);fill('Pass',password);fill('Tip',tip);op('Restore','perfil vacío')
 c.close()
 print('CUSTODIA versiones, plazo, bloqueo, firma, huella, control y no sobrescritura OK')
 c,p=start();click('custTabRestore')
 bad.write_bytes(raw[:-1]+bytes([raw[-1]^1]))
 file(bad);fill('Pass',password);fill('Tip',tip);op('Restore','No se pudo')
 file(backup);fill('Pass',password);fill('Tip',first);op('Restore','no coincide')
 fill('Pass',password);fill('Tip',tip);op('Restore','restaurado')
 latest=code('Control actual');assert latest!=tip
 get('custLog','audit2');click('custLock');click('custTabAudit')
 file(d/'audit2');fill('Pin',pin);fill('Tip',tip);op('Audit','Hay 1 evento posterior.')
 # An outdated copy of the log cannot pass for the current one.
 file(d/'audit');fill('Pin',pin);fill('Tip',latest);op('Audit','copia anterior a ese control')
 click('custTabOpen');fill('Pass',password);op('Open','Registro abierto')
 detail(2);assert get('custGet2','recovered').read_bytes()==a.read_bytes()
 p.set_viewport_size({'width':390,'height':844})
 assert p.evaluate('document.documentElement.scrollWidth')<=390
 p.set_viewport_size({'width':1280,'height':900})
 p.evaluate("""()=>new Promise((resolve,reject)=>{
  const r=indexedDB.open('sello-custodia-v1')
  r.onsuccess=()=>{
   const tx=r.result.transaction('records','readwrite'),store=tx.objectStore('records')
   tx.oncomplete=()=>resolve();tx.onabort=()=>reject(Error())
   const cursor=store.openCursor()
   cursor.onsuccess=()=>{
    const c=cursor.result
    if(c.key==='head')return c.continue()
    store.put(new Blob([new Uint8Array(c.value.size)]),c.key)
   }
  }
 })""")
 op('Check','No se pudo')
 assert not issues,issues
 print('CUSTODIA restauración íntegra, alteraciones rechazadas, móvil y cero solicitudes HTTP durante operaciones OK')
 b.close()
