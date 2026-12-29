"""Dos pestañas que intentan crear simultáneamente una clave."""
from pathlib import Path
import os,secrets,json
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 ctx=browser.new_context(offline=True)
 pages=[ctx.new_page(),ctx.new_page()]
 for p in pages:
  p.goto((Path(__file__).resolve().parent/'dist/index.html').as_uri())
  p.locator('[data-action=page4]').first.click()
  s=secrets.token_urlsafe(20)
  p.fill('#password',s);p.fill('#confirm',s)
 pages[0].evaluate("""async()=>{
   const gate=new Promise(r=>window.releaseLock=r)
   await new Promise(ready=>{navigator.locks.request('sello-keys',()=>{ready();return gate})})
 }""")
 for p in pages:p.locator('[data-action=create]').click()
 for i in range(150):
  if pages[0].evaluate("async()=> (await navigator.locks.query()).pending.length===2"):break
  pages[0].wait_for_timeout(100)
 else:raise AssertionError('No se superpusieron las dos operaciones')
 pages[0].evaluate('window.releaseLock()')
 for p in pages:expect(p.locator('dialog')).to_be_hidden()
 for p in pages:expect(p.locator('code')).to_have_count(1)
 assert pages[0].locator('code').inner_text()==pages[1].locator('code').inner_text()
 assert len(json.loads(pages[0].evaluate("localStorage.getItem('sello1:keys')")))==1
 print('Concurrencia OK')
