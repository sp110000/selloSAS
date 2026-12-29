from playwright.sync_api import sync_playwright
import os,pathlib
with sync_playwright() as pl:
 b=pl.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=['--no-sandbox'])
 p=b.new_page(offline=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
 p.goto((pathlib.Path(__file__).resolve().parents[1]/"design/SELLO_0.1.1.html").as_uri())
 for w in [1360,390]:
  p.set_viewport_size({'width':w,'height':878})
  for n,t in enumerate(['Claro','Oscuro']):
   p.locator('header .seg button').nth(n).click(timeout=2000)
   for i in range(13):
    if w==390:p.select_option('#mobile',index=i)
    elif i in [5,8,4,9,10,11]:
     p.click('[data-id="12"]')
     p.locator('.tools button').nth([5,8,4,9,10,11].index(i)).click()
    else:p.click('[data-id="'+str(i)+'"]')
    assert p.evaluate('idx')==i and p.evaluate('dark')==bool(n)
    assert p.locator('h1').is_visible()
    if i==2:
     for j in [0,2,3,1]:p.select_option('[aria-label="Escenario de ejemplo"]',index=j)
     p.get_by_role('button',name='Profesional').click()
     for j in [0,2,1]:p.select_option('[aria-label="Perfil de ejemplo"]',index=j)
    if p.evaluate('document.documentElement.scrollWidth')>w:errors.append([w,i])
    if w==1360 and i in [0,2,12] and os.getenv("SHOTS"):
     p.screenshot(path=os.environ['SHOTS']+'/SELLO_011_'+str(i)+t+'.png',full_page=True)
 p.select_option('#mobile',index=0)
 p.get_by_role('button',name='Ampliar emblema').click()
 assert p.locator('.zoom').is_visible()
 p.keyboard.press('Escape')
 for i in range(3):
  p.locator('.hero .actions button').nth(i).click()
  assert p.evaluate('idx')==i+1
  p.select_option('#mobile',index=0)
 print(b.version,errors)
 assert not errors
