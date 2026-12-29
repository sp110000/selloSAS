from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,secrets
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 c=b.new_context()
 p,q=c.new_page(),c.new_page()
 def click(page,id):page.locator('[data-action=cust'+id+']').click()
 def status(page,string):expect(page.locator('#vStatus')).to_contain_text(string,timeout=20000)
 for page in (p,q):
  page.goto((Path(__file__).resolve().parent/'dist/index.html').as_uri());page.locator('[data-action=page9]').click()
 c.set_offline(True)
 key=secrets.token_urlsafe(24)
 click(p,'TabCreate')
 p.fill('#vWho','Test');p.fill('#vPass',key);p.fill('#vConfirm',key)
 click(p,'Create');status(p,'Registro abierto')
 q.fill('#vPass',key);click(q,'Open');status(q,'Registro abierto')
 click(p,'Check');status(p,'Integridad comprobada')
 click(q,'Check');status(q,'cambió en otra pestaña')
 click(q,'Lock');q.fill('#vPass',key);click(q,'Open');status(q,'Registro abierto')
 click(q,'Check');status(q,'Integridad comprobada')
 print('Concurrent writes rejected, reopen OK')
 b.close()
