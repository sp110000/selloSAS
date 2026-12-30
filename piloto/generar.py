"""Recorre la guía con los textos visibles, toma las capturas y genera el PDF."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import base64,os,re,secrets,tempfile
here=Path(__file__).resolve().parent;root=here.parent;ex=here/'ejemplos'
version=re.search(r"'([\d.]+)'",(root/'web/version.js').read_text()).group(1)
shots={}
with sync_playwright() as pw,tempfile.TemporaryDirectory() as td:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox']);d=Path(td)
 class Person:
  def __init__(s,letter):
   s.dir=d/letter;s.dir.mkdir();s.phrase=secrets.token_urlsafe(24)
   s.p=b.new_context(offline=True,accept_downloads=True,locale='es-CO',device_scale_factor=2,viewport={'width':1180,'height':900}).new_page();s.p.set_default_timeout(int(os.getenv('ESPERA','60000')))
   s.p.goto((root/'web/dist/index.html').as_uri());s.open('Identidad')
   s.p.get_by_label('Frase de protección').fill(s.phrase);s.p.get_by_label('Repite la frase').fill(s.phrase);s.press('Crear clave')
   expect(s.p.locator('#warning')).to_contain_text('Clave creada');s.fp=s.p.locator('code').first.inner_text();assert len(s.fp)==43
  def open(s,name):s.p.locator('[data-action^=page]').filter(has_text=re.compile('^\\s*'+name+'\\s*$')).first.click()
  def press(s,name):s.p.locator('.content').get_by_role('button',name=name,exact=True).first.click()
  def box(s,title):return s.p.locator('.box').filter(has=s.p.get_by_role('heading',name=title))
  def take(s,name):
   with s.p.expect_download() as ev:s.press(name)
   f=s.dir/ev.value.suggested_filename;ev.value.save_as(f);return f
  def load(s,rule,pin):
   s.open('Gobierno');s.p.get_by_label('Regla y firma').set_input_files(rule);s.p.get_by_label('Huella de la autoridad').fill(pin);s.press('Comprobar regla')
   expect(s.p.locator('#gStatus')).to_contain_text('Regla comprobada')
  def decide(s,doc,choice='Aprobar',note='',shot=None):
   x=s.box('Emitir mi decisión');x.get_by_label('Documento').set_input_files(doc);x.get_by_label(re.compile('^Decisión')).select_option(label=choice)
   x.get_by_label('Observación').fill(note);x.get_by_label('Frase de protección').fill(s.phrase)
   if shot:shots[shot]=x.screenshot()
   f=s.take('Firmar decisión');assert f.suffix=='.sello-acto';return f
  def result(s,doc,acts,want,shot=None):
   x=s.box('Comprobar un expediente');x.get_by_label('Documento').set_input_files(doc);x.get_by_label('Decisiones').set_input_files(acts);s.press('Comprobar aprobaciones')
   r=s.box('Resultado');expect(r.locator('.pill')).to_have_text(want);expect(r).to_contain_text(doc.name)
   if shot:shots[shot]=r.screenshot()
   return r
 A,B,C=(Person(x) for x in 'ABC')
 A.open('Gobierno');A.press('Preparar una regla');A.p.get_by_label('Dependencia o trámite').fill('Compras')
 for who,name,role in ((B,'Persona B','Revisión'),(C,'Persona C','Firma')):
  A.p.get_by_label('Nombre').fill(name);A.p.get_by_label('Rol',exact=True).fill(role);A.p.get_by_label('Huella pública').fill(who.fp);A.press('Añadir responsable')
  expect(A.p.locator('#gStatus')).to_contain_text('añadido')
 shots['regla']=A.box('Responsables').screenshot()
 rule=A.take('Descargar regla');assert rule.name=='SELLO-regla.json'
 A.open('Proteger');A.p.set_input_files('#picker',rule);A.p.get_by_label('Frase de protección').fill(A.phrase);A.press('Firmar archivos')
 sig=A.take('Descargar firma');assert sig.name=='SELLO-regla.json.sello.jws'
 for x in (B,C,A):x.load([rule,sig],A.fp)
 doc=ex/'solicitud.txt';acts=[B.decide(doc,shot='decision'),C.decide(doc)]
 A.result(doc,acts[:1],'Faltan decisiones');A.result(doc,acts,'Aprobado según la regla','aprobado')
 r=A.result(ex/'solicitud-alterada.txt',acts,'Faltan decisiones');assert r.get_by_text('Corresponde a otro documento').count()==2
 two=ex/'solicitud-2.txt';A.result(two,[B.decide(two),C.decide(two,'Rechazar','Precio excesivo')],'Rechazado')
 html=(here/'guia.html').read_text(encoding='utf-8').replace('{{VERSION}}',version)
 for k,v in shots.items():html=html.replace('{{'+k+'}}','data:image/png;base64,'+base64.b64encode(v).decode())
 assert '{{' not in html
 p=b.new_page();p.set_content(html);p.pdf(path=here/'Guia_piloto_Gobierno.pdf',prefer_css_page_size=True,print_background=True,display_header_footer=False)
print('GUIA recorrida paso a paso y PDF generado OK')
