from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from tempfile import TemporaryDirectory
import os,subprocess
with sync_playwright() as pw, TemporaryDirectory() as tmp:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 p=b.new_context(viewport={'width':1360,'height':920}).new_page();p.set_default_timeout(15000)
 p.goto((Path(__file__).resolve().parent/'dist/index.html').as_uri())
 p.context.set_offline(True)
 issues=[]
 p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
 p.on('pageerror',lambda e:issues.append(str(e)))
 def click(id):p.locator('[data-action='+id+']').first.click()
 import secrets
 password=secrets.token_urlsafe(24)
 click('page9');click('custTabCreate')
 p.fill('#vWho','Ensayo');p.fill('#vPass',password);p.fill('#vConfirm',password);click('custCreate')
 expect(p.locator('#vStatus')).to_contain_text('Registro abierto',timeout=30000)
 def page():
  q=p.context.new_page()
  q.goto((Path(__file__).resolve().parent/'dist/index.html').as_uri())
  q.on('pageerror',lambda e:issues.append(str(e)))
  q.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
  q.locator('[data-action=page10]').first.click()
  return q
 def unlock(q,recover):
  if recover:q.locator('[data-action=sttab2]').click()
  q.locator('[data-action='+('stresume' if recover else 'stauto')+']').click()
  q.fill('#draftDialog input',password)
  q.locator('#draftDialog .btn').click()
  if recover:
   q.wait_for_selector('#draftDialog select')
   q.locator('#draftDialog .btn').click()
  expect(q.locator('#draftStatus')).to_contain_text('recuperado' if recover else 'cifrado guardado',timeout=20000)
 def rename(q,value):
  q.fill('[data-prop=name]',value);q.keyboard.press('Tab')
 click('page10');unlock(p,False)
 unique=secrets.token_hex(14)
 rename(p,unique)
 expect(p.locator('#draftStatus')).to_contain_text('cifrado guardado')
 assert unique not in p.evaluate('JSON.stringify(localStorage)')
 q=page();p.close();p=q
 unlock(p,True);expect(p.locator('[data-prop=name]')).to_have_value(unique)
 other=page();unlock(other,True)
 rename(p,'Cambios principales');expect(p.locator('#draftStatus')).to_contain_text('cifrado guardado')
 rename(other,'Desactualizada');expect(other.locator('#draftStatus')).to_contain_text('Otra pestaña')
 other.close()
 click('stnew');expect(p.locator('#draftStatus')).to_contain_text('Nuevo proyecto')
 unlock(p,True);expect(p.locator('[data-prop=name]')).to_have_value('Cambios principales')
 assert not issues,issues
 print('DRAFT OK recuperación, aislamiento y conflicto')
