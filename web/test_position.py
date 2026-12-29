from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from tempfile import TemporaryDirectory
from fixtures import generate
from PIL import Image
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
 def click(id):p.locator('[data-action='+id+']').first.click()
 import secrets
 password=secrets.token_urlsafe(24)
 click('page9');click('custTabCreate')
 p.fill('#vWho','Ensayo');p.fill('#vPass',password);p.fill('#vConfirm',password);click('custCreate')
 expect(p.locator('#vStatus')).to_contain_text('Registro abierto',timeout=30000)
 click('page10');click('stink')
 r=p.locator('#handwriting canvas').bounding_box()
 x,y=r['x'],r['y']
 p.mouse.move(x+50,y+120);p.mouse.down()
 for a,h in [(110,30),(140,160),(175,80),(250,140),(540,70)]:p.mouse.move(x+a,y+h,steps=15)
 p.mouse.up()
 for k in ['Deshacer','Rehacer','Insertar firma']:p.locator('#handwriting button').filter(has_text=k).click()
 assert p.locator('#artboard image').count()==1
 click('stsave');expect(p.locator('#warning')).to_contain_text('Custodia')
 image=p.locator('#artboard image').get_attribute('href')
 def unlock():
  p.fill('#projectVault input[type=password]',password)
  p.locator('#projectVault .btn').click()
  p.locator('#projectVault select').wait_for(timeout=30000)
  p.locator('#projectVault .btn').click()
 click('stvault');unlock()
 expect(p.locator('#projectVault [role=status]')).to_contain_text('cifrada guardada')
 p.locator('#projectVault button').first.click()
 assert 'data:image/png' not in p.evaluate('JSON.stringify(localStorage)')
 click('stnew');click('sttab2');click('strecover');unlock()
 expect(p.locator('#artboard image')).to_have_attribute('href',image)
 print('CUSTODIA ESTUDIO OK')
 click('sttab1');click('sttpl0')
 source=d/'base.pdf';original=source.read_bytes()
 p.set_input_files('#stPdf',source);click('stpreview')
 stamp=p.locator('.proof canvas').last
 try:stamp.wait_for()
 except:print(p.inner_text('#warning'),issues);raise
 stamp.scroll_into_view_if_needed()
 r=stamp.bounding_box()
 p.mouse.move(r['x']+20,r['y']+20);p.mouse.down();p.mouse.move(r['x']-160,r['y']-180,steps=20);p.mouse.up()
 stamp.press('ArrowLeft')
 r=stamp.bounding_box();page=p.locator('.proof').bounding_box()
 left=(r['x']-page['x'])*600/page['width'];top=(r['y']-page['y'])*800/page['height']
 assert left<400 and top<580,(left,top)
 if os.getenv('SHOTS'):p.screenshot(path='/tmp/sello-preview.png')
 with p.expect_download() as ev:click('stcopy')
 ev.value.save_as(d/'stamped.pdf')
 subprocess.run(['pdftoppm','-singlefile','-r','72','-png',d/'stamped.pdf',d/'proof'],check=True)
 im=Image.open(d/'proof.png').convert('L')
 box=im.point(lambda v:255 if v<180 else 0).crop((70,0,600,800)).getbbox()
 print('Preview',left,top,'Poppler',box)
 assert abs(box[0]+70-left)<6 and abs(box[1]-top)<6
 assert source.read_bytes()==original and not issues,issues
 print('POSITION OK')
