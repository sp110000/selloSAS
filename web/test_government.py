"""Reglas y aprobaciones entre perfiles separados, sin red ni servidor."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json,os,re,secrets,shutil,subprocess,tempfile
root=Path(__file__).resolve().parent
with sync_playwright() as pw,tempfile.TemporaryDirectory() as td:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox']);d=Path(td);issues=[]
 expect.set_options(timeout=int(os.getenv('ESPERA','60000')))
 url=(root/'dist/index.html').as_uri()
 def native(pair,doc,acts,web,rev='1'):
  """The Rust engine must reach the same result for the same case."""
  with tempfile.TemporaryDirectory() as box:
   for i,a in enumerate(acts):shutil.copy(a,Path(box)/('%03d.sello-acto'%i))
   run=lambda pin,rev:subprocess.run([os.environ['SELLO_NATIVE'],'aprobacion',chief.alg,pin,rev,*(map(str,pair) if isinstance(pair,list) else (str(pair),'-')),str(doc),box],capture_output=True,text=True,encoding='utf-8')
   out=run(chief.fp,rev);n=json.loads(out.stdout)
   assert n['estado']==web['estado'] and n['roles']==web['roles'] and n['regla']==web['regla'] and n['documento']==web['documento'] and n['regla_vencida']==web['reglaVencida'],(n,web)
   assert [x['valida'] for x in n['decisiones']]==[x['status']=='Válida' for x in web['decisiones']],(n,web)
   assert out.returncode==(3 if n['estado']=='rechazado' else 0 if n['estado']=='aprobado' and not n['regla_vencida'] else 2)
   assert run('A'*43,rev).returncode==1 and run(chief.fp,'9').returncode==1
 class Person:
  def __init__(s,name,alg=None):
   s.name,s.alg,s.phrase=name,alg,secrets.token_urlsafe(24)
   p=s.p=b.new_context(offline=True,accept_downloads=True).new_page();p.set_default_timeout(int(os.getenv('ESPERA','60000')))
   p.on('pageerror',lambda e:issues.append(str(e)));p.on('dialog',lambda x:x.accept())
   p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
   p.goto(url)
   if alg:
    s.go(4);p.select_option('#profile',alg);p.fill('#password',s.phrase);p.fill('#confirm',s.phrase);s.click('create')
    expect(p.locator('#warning')).to_contain_text('Clave creada')
    s.fp=p.locator('code').first.inner_text()
  def click(s,i):s.p.locator('[data-action='+i+']').first.click()
  def go(s,n):s.click('page%d'%n)
  def save(s):
   if not s.p.locator('[data-action=govSave]').is_visible():s.p.locator('summary',has_text='otro equipo').click()
   s.click('govSave')
  def says(s,t):expect(s.p.locator('#gStatus')).to_contain_text(t)
  def sign(s,doc):
   s.go(1);s.p.select_option('#profile',s.alg)
   if s.p.locator('[data-action=clear]').count():s.click('clear')
   s.p.set_input_files('#picker',doc);s.p.fill('#password',s.phrase);s.click('run')
   with s.p.expect_download() as ev:s.click('all')
   out=Path(str(doc)+'.sello.jws');ev.value.save_as(out);return [doc,out]
  def load(s,pair,authority,pin=None):
   s.go(11);s.p.set_input_files('#gRule',pair);s.p.fill('#gAuth',authority.fp if pin is None else pin);s.click('govLoad')
  def decide(s,doc,choice='aprobado',note='',phrase=None):
   s.p.set_input_files('#gDoc',doc);s.p.select_option('#gChoice',choice);s.p.fill('#gNote',note);s.p.fill('#gPass',phrase or s.phrase)
   n=len(list(d.glob('*.sello-acto')))
   with s.p.expect_download() as ev:s.click('govSign')
   out=d/('%d.sello-acto'%n);ev.value.save_as(out);assert s.p.input_value('#gPass')=='';return out
  def check(s,doc,acts,pair=None):
   s.p.set_input_files('#gFile',doc);s.p.set_input_files('#gActs',acts);s.click('govCheck');s.says('decisiones válidas')
   with s.p.expect_download() as ev:s.click('govReport')
   r=json.loads(ev.value.path().read_text())
   if os.getenv('SELLO_NATIVE') and pair:native(pair,doc,acts,r)
   return r
 chief=Person('Autoridad','ML-DSA-65');ana=Person('Ana <Ruiz>','Ed25519');luis=Person('Luis Gil','ML-DSA-65');eva=Person('Eva Paz','Ed25519');mallory=Person('Intruso','Ed25519');clerk=Person('Archivo')
 p=chief.p
 def member(who,role,fp=None,name=None):
  p.fill('#gName',name or who.name);p.fill('#gRole',role);p.select_option('#gAlg',who.alg);p.fill('#gFp',fp or who.fp);chief.click('govAdd')
 def rule(name):
  box=d/name;box.mkdir();out=box/'SELLO-regla.json'
  with p.expect_download() as ev:chief.save()
  ev.value.save_as(out);return out
 chief.go(11);chief.click('govTabMake');p.fill('#gScope','Contratación')
 chief.save();chief.says('responsables')
 member(ana,'Revisión');chief.says('añadido');assert p.input_value('#gScope')=='Contratación'
 # Separation of duties: one person, one key, one role.
 member(ana,'Firma',fp='A'*43);chief.says('un solo rol')
 member(ana,'Firma',name='Otra Persona');chief.says('ya pertenece')
 member(ana,'Firma',fp='A'*42,name='Otra');chief.says('43 caracteres')
 member(luis,'Firma');chief.says('añadido');member(eva,'Revisión');chief.says('añadido')
 p.fill('.gNeed[data-role="Firma"]','2');chief.save();chief.says('más decisiones')
 p.fill('.gNeed[data-role="Firma"]','1')
 if os.getenv('SHOTS'):p.screenshot(path=os.getenv('SHOTS')+'/rule.png',full_page=True)
 r1=chief.sign(rule('r1'))
 doc=d/'contrato.txt';doc.write_text('Contrato 42');other=d/'otro.txt';other.write_text('Contrato 43')
 # The rule needs its signature and an authority confirmed by the user.
 ana.load(r1[:1],chief);ana.says('su firma .jws')
 ana.load(r1,chief,'');ana.says('No se aceptó')
 ana.load(r1,mallory);ana.says('No se aceptó')
 ana.load(r1,chief,'A'*43);ana.says('No se aceptó')
 ana.load(r1,chief);ana.says('Regla comprobada')
 # A wrong phrase, an empty refusal and a foreign key produce no decision.
 ana.p.set_input_files('#gDoc',doc);ana.p.fill('#gPass','incorrecta incorrecta');ana.click('govSign');expect(ana.p.locator('#gStatus')).not_to_contain_text('Procesando');assert 'firmada' not in ana.p.inner_text('#gStatus')
 ana.p.select_option('#gChoice','rechazado');ana.p.fill('#gPass',ana.phrase);ana.click('govSign');ana.says('motivo')
 a1=ana.decide(doc);ana.says('Decisión firmada')
 mallory.load(r1,chief);mallory.says('Regla comprobada');assert not mallory.p.locator('#gDoc').count()
 luis.load(r1,chief);l1=luis.decide(doc)
 eva.load(r1,chief);e1=eva.decide(doc)
 clerk.load(r1,chief);cur=r1
 r=clerk.check(doc,[a1],cur);assert r['estado']=='incompleto' and r['roles'][1]['pendientes']==['Luis Gil'],r
 # The same person twice never counts as two.
 assert clerk.check(doc,[a1,e1],cur)['estado']=='incompleto'
 r=clerk.check(doc,[a1,l1],cur);assert r['estado']=='aprobado' and not r['informeFirmado']
 assert 'contrato' not in json.dumps(r)
 assert clerk.p.locator('#government .pill.ok').count()==2 and 'Ana <Ruiz>' in clerk.p.inner_text('#government')
 if os.getenv('SHOTS'):clerk.p.screenshot(path=os.getenv('SHOTS')+'/approved.png',full_page=True)
 r=clerk.check(other,[a1,l1],cur);assert r['estado']=='incompleto' and all('otro documento' in x['status'] for x in r['decisiones'])
 # Tampering: edited decision, transplanted signature, another member's name, junk.
 raw=json.loads(a1.read_text());enc=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
 def forged(name,act=None,jws=None):
  f=d/name;f.write_text(enc({'format':raw['format'],'act':enc(act) if act else raw['act'],'jws':jws or raw['jws']}));return f
 act=json.loads(raw['act'])
 bad=[forged('f1',{**act,'at':'2020-01-01T00:00:00.000Z'}),forged('f2',{**act,'member':'Luis Gil','role':'Firma'}),forged('f3',{**act,'role':'Firma'}),forged('f4',jws=json.loads(e1.read_text())['jws']),d/'f5']
 bad[4].write_text('{}');bad=[f.rename(f.with_suffix('.sello-acto')) for f in bad]
 r=clerk.check(doc,bad,cur);assert r['estado']=='incompleto' and not any(x['status']=='Válida' for x in r['decisiones']),r
 # A refusal prevails even if the same person also approved.
 l2=luis.decide(doc,'rechazado','Falta anexo');r=clerk.check(doc,[a1,l1,l2],cur);assert r['estado']=='rechazado' and r['roles'][1]['aprobaron']==[],r
 if os.getenv('VECTORS'):
  v=Path(os.environ['VECTORS']);v.mkdir()
  for f in r1:shutil.copy(f,v/f.name)
  shutil.copy(doc,v/doc.name);json.dump({'alg':chief.alg,'autoridad':chief.fp},(v/'huellas.json').open('w'),indent=2)
  for name,acts in (('aprobado',[a1,l1]),('incompleto',[a1,e1]),('rechazado',[a1,l1,l2])):
   (v/name).mkdir()
   for i,a in enumerate(acts):shutil.copy(a,v/name/('%d.sello-acto'%i))
 # Revision 2 replaces Eva. Old decisions do not carry over and revision 1 is refused.
 chief.load(r1,chief);chief.says('Regla comprobada');chief.click('govNext');assert p.input_value('#gRev')=='2'
 p.locator('#government .section',has_text='Eva Paz').locator('button').click();p.fill('#gUntil','2020-01-01');r2=chief.sign(rule('r2'))
 clerk.load(r2,chief);clerk.says('Regla comprobada');cur=r2;r=clerk.check(doc,[a1,l1],cur);assert r['estado']=='incompleto' and r['reglaVencida'] and all('otra regla' in x['status'] for x in r['decisiones'])
 clerk.click('govClose');clerk.load(r1,chief);clerk.says('anterior a la revisión 2')
 clerk.p.reload();clerk.load(r1,chief);clerk.says('anterior a la revisión 2')
 ana.load(r2,chief);ana.says('Regla comprobada');ana.p.set_input_files('#gDoc',doc);ana.p.fill('#gPass',ana.phrase);ana.click('govSign');ana.says('vencida')
 # Same revision number with different content.
 chief.go(11);chief.click('govTabMake');p.fill('#gUntil','');alt=chief.sign(rule('r2b'));clerk.load(alt,chief);clerk.says('dos reglas distintas')
 # Signed in place: a single file, already loaded for the authority.
 def seal(phrase=None):p.fill('#gRulePass',phrase or chief.phrase);chief.click('govRule')
 chief.go(11);chief.click('govTabMake');assert p.input_value('#gRev')=='2' and p.locator('#government .section h3').count()>=3
 p.select_option('#gKey',chief.alg)
 p.fill('#gRev','3');seal('frase equivocada 123');chief.says('No se pudo abrir la clave')
 p.fill('#gUntil','2020-01-01');seal();chief.says('ya pasó');p.fill('#gUntil','')
 with p.expect_download() as ev:seal()
 pack=d/ev.value.suggested_filename;ev.value.save_as(pack);assert pack.name=='SELLO-revision-3.sello-regla'
 chief.says('Regla firmada y cargada');assert 'revisión 3' in p.inner_text('#government') and chief.fp in p.inner_text('#government')
 chief.click('govTabMake');p.fill('#gUntil','2090-01-01');seal();chief.says('Ya firmaste otra regla con la revisión 3')
 for who in (ana,clerk):who.go(0);who.load(pack,chief);who.says('Regla comprobada')
 a3=ana.decide(doc);l=json.loads(pack.read_text());assert clerk.check(doc,[a3],pack)['estado']=='incompleto'
 clerk.click('govClose')
 for name,change in (('x1',{'rule':l['rule'].replace('Ana','Eva')}),('x2',{'jws':json.loads(a3.read_text())['jws']}),('x3',{'jws':'e30.e30.AA'}),('x4',{'extra':1})):
  f=d/(name+'.sello-regla');f.write_text(enc({**l,**change}));clerk.load(f,chief);expect(clerk.p.locator('#gStatus')).to_contain_text(re.compile('No se aceptó|incompatible'))
 clerk.load(pack,chief,'');clerk.says('No se aceptó')
 other_key=Person('Nueva','Ed25519');q=other_key.p;other_key.go(11);other_key.click('govTabMake');assert q.locator('#gKey option').count()==1
 # Unknown fields or reordering are refused even when correctly signed.
 odd=d/'odd';odd.mkdir();o=odd/'SELLO-regla.json';o.write_text(r2[0].read_text().replace('"revision":2','"revision":4,"extra":1'));clerk.go(0);clerk.load(chief.sign(o),chief);clerk.says('incompatible')
 clerk.p.evaluate("localStorage.setItem('sello1:rules','{')");clerk.load(r2,chief);clerk.says('dañado');assert clerk.p.evaluate("localStorage.getItem('sello1:rules')")=='{'
 p=clerk.p;p.set_viewport_size({'width':390,'height':844});assert p.evaluate('document.documentElement.scrollWidth')<=390
 ana.p.set_viewport_size({'width':390,'height':844});assert ana.p.evaluate('document.documentElement.scrollWidth')<=390
 assert not issues,issues
 print('GOBIERNO regla, roles separados, aprobación, rechazo, alteraciones, revisiones y sin red OK')
