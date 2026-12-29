"""Corpus sintético local, con variaciones conocidas."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from tempfile import TemporaryDirectory
import os,hashlib,subprocess,base64,json
root=Path(__file__).resolve().parent
with sync_playwright() as pw, TemporaryDirectory() as tmp:
 d=Path(tmp)
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 c=b.new_context(accept_downloads=True)
 p=c.new_page();issues=[]
 p.set_default_timeout(30000)
 p.on('pageerror',lambda e:print('PAGE',e) or issues.append(str(e)))
 p.on('console',lambda m:print(m.type,m.text[:200]) if m.type in ('error','warning') else None)
 if os.getenv('SELLO_LIVE')=='1':
  url='https://sello.historiasclinicas.net/'
  response=p.goto(url)
  assert response.status==200 and p.url==url
  assert hashlib.sha256(response.body()).hexdigest()==(root/'release.sha256').read_text().split()[0]
 else:p.goto((root/'dist/index.html').as_uri())
 c.set_offline(True)
 p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
 def click(id):p.locator('[data-action="'+id+'"]').first.click()
 def get(id,name):
  with p.expect_download() as ev:click(id)
  ev.value.save_as(d/name)
  return d/name
 def compare(a,b,ocr=False):
  p.set_input_files('#original',d/a);p.set_input_files('#candidate',d/b)
  p.set_checked('#useOCR',ocr);click('labRun')
  p.wait_for_selector('#labBusy',state='detached',timeout=100000)
  print(a,b,p.inner_text('#stage'))
  assert p.locator('#match').count()
  expect(p.locator('#inspection h3').first).to_be_visible()
  return json.loads(get('labJSON','diff.json').read_bytes())
 def image(name,value,dot=False):
  url=p.evaluate("""([v,dot])=>{
   const canvas=document.createElement('canvas');canvas.width=960;canvas.height=240
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='white';ctx.fillRect(0,0,960,240)
   ctx.fillStyle='black';ctx.font='bold 76px sans-serif';ctx.fillText('TOTAL '+v,90,140)
   if(dot)ctx.fillRect(73,28,1,1)
   return canvas.toDataURL()
  }""",[value,dot])
  (d/name).write_bytes(base64.b64decode(url.split(',')[1]))
 click('page8')
 (d/'a.txt').write_text('Precio 1500 <script>');(d/'b.txt').write_text('Precio 2500 <script>')
 assert compare('a.txt','b.txt')['rows'][0]['numeric']
 assert '2500' in p.inner_text('#words')
 image('a.png','12345');image('b.png','12345',True)
 result=compare('a.png','b.png')
 assert result['rows'][0]['count']==1 and result['rows'][0]['bounds']==[73,28,73,28],result
 assert get('labPNG','map.png').read_bytes().startswith(b'\x89PNG')
 click('labOverlay');p.fill('#blend','32');click('labMap')
 assert compare('a.png','a.png')['rows'][0]['count']==0
 image('b.png','67890')
 result=compare('a.png','b.png',True)
 print('OCR',p.inner_text('#words')[:90])
 assert result['rows'][0]['numeric'] and '12345' in p.inner_text('#words') and '67890' in p.inner_text('#words')
 subprocess.run(['node','--input-type=module','-e',"""
 import {PDF,StandardFonts} from '@libpdf/core'
 import {readFileSync,writeFileSync} from 'node:fs'
 for(const key of ['a','b']){
  const doc=PDF.create()
  const image=doc.embedImage(readFileSync(process.argv[1]+'/'+key+'.png'))
  doc.addPage({size:'a4'}).drawImage(image,{x:35,y:480,width:480,height:120})
  writeFileSync(process.argv[1]+'/'+key+'scan.pdf',await doc.save())
 }
 for(const [name,values] of Object.entries({a:[1,2,3],b:[2,1,4,5],c:[1,3]})){
  const doc=PDF.create()
  for(const n of values)doc.addPage({size:'a4'}).drawText('Factura '+n,{font:StandardFonts.Helvetica,size:32,x:40,y:670})
  writeFileSync(process.argv[1]+'/'+name+'.pdf',await doc.save())
 }
 """,tmp],cwd=root,check=True)
 result=compare('a.pdf','b.pdf')
 print([x['status'] for x in result['rows']])
 assert [x['status'] for x in result['rows']]==['Otra posición','Otra posición','Modificada o sustituida','Añadida']
 assert result['rows'][2]['count']>0 and result['rows'][2]['numeric']
 p.select_option('#match','2')
 expect(p.locator('#words')).to_contain_text('Factura')
 pdf=get('labReport','report.pdf')
 assert 'FORENSE' in subprocess.check_output(['pdftotext',pdf,'-']).decode()
 assert compare('a.pdf','c.pdf')['rows'][1]['status']=='Eliminada'
 scanned=compare('ascan.pdf','bscan.pdf',True)['rows'][0]
 assert scanned['numeric'] and scanned['count']>0 and scanned['a']['confidence'] is not None,scanned
 print('PDF OCR OK')
 click('labSwap');click('labRun');click('labCancel')
 expect(p.locator('#stage')).to_contain_text('cancelado')
 p.set_viewport_size({'width':390,'height':844})
 assert p.evaluate('document.documentElement.scrollWidth')<=390
 assert not issues,issues
 print('FORENSE OK')
