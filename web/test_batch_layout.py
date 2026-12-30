from pathlib import Path
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 p=b.new_page()
 p.context.set_offline(True)
 p.goto(Path(os.getenv('SELLO_HTML',Path(__file__).resolve().parent/'dist/index.html')).as_uri())
 p.locator('[data-action=page7]').first.click()
 for dark in [0,1]:
  p.locator('[data-action=theme'+str(dark)+']').click()
  p.locator('[data-action=pdfBatch]').click()
  p.click('#bpStorage summary')
  for width,height in [(390,844),(768,1024),(1440,900)]:
   p.set_viewport_size(dict(width=width,height=height))
   assert p.locator('#batchPDF').evaluate('d=>d.scrollWidth<=d.clientWidth+1 && d.getBoundingClientRect().width<=innerWidth'),width
   print(width,dark,'OK')
  p.click('#bpClose')
 b.close()
