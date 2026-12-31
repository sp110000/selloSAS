import {ruleName,buildRule,readRule,buildRuleFile,readRuleFile,expired,buildAct,buildActFile,readActFile,evaluate,acceptRule} from './government.js'
import {issuers,judge} from './trust.js'
import {VERSION} from './version.js'

export function createGovernment({$,esc,box,btn,help,line,tag,save,workerURL,identity}){
 let rule,draft,result,mode='Use',busy=false,epoch=0,worker
 const algs=['Ed25519','ML-DSA-65']
 const fresh=()=>({scope:'',revision:1,until:'',members:[],need:{}})
 draft=fresh()
 const input=(id,label,type='text',attrs='')=>'<label>'+label+'<input id="g'+id+'" type="'+type+'" autocomplete="off" spellcheck="false" '+attrs+'></label>'
 const pick=(id,label,options,value)=>'<label>'+label+'<select id="g'+id+'">'+options.map(([v,t])=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>'
 const roles=()=>[...new Set(draft.members.map(m=>m.role))]
 function builder(){
  const own=algs.map(identity).filter(Boolean)
  return box('<h2>Preparar una regla</h2>'+help('La autoridad define quién revisa y quién firma. Cada persona tiene una sola clave y un solo rol, así nadie cuenta dos veces. Pide a cada responsable su huella y confírmala por otra vía.')+
   '<div class="modes">'+input('Scope','Dependencia o trámite','text','maxlength="120" value="'+esc(draft.scope)+'"')+input('Rev','Revisión','number','min="1" max="1000000" value="'+draft.revision+'"')+input('Until','Vence · opcional (UTC)','date','value="'+esc(draft.until)+'"')+'</div>')+
   box('<h2>Responsables</h2><div class="modes">'+input('Name','Nombre','text','maxlength="80"')+input('Role','Rol','text','maxlength="60" placeholder="Revisión, Firma" list="gRoles"')+'<datalist id="gRoles">'+roles().map(r=>'<option value="'+esc(r)+'">').join('')+'</datalist></div>'+
   pick('Alg','Perfil de su clave',[[algs[0],'Estándar · Ed25519'],[algs[1],'Poscuántico · ML-DSA-65']])+input('Fp','Huella pública')+btn('govAdd','Añadir responsable',5)+
   draft.members.map((m,i)=>'<div class="section">'+line('<div><h3>'+esc(m.name)+'</h3><p>'+esc(m.role)+' · '+esc(m.alg)+'</p><code>'+esc(m.fp)+'</code></div>',btn('govDrop'+i,'Quitar',null,'link'))+'</div>').join('')+
   (roles().length?'<div class="section"><h3>Decisiones necesarias por rol</h3><div class="modes">'+roles().map((r,i)=>'<label>'+esc(r)+'<input class="gNeed" data-role="'+esc(r)+'" type="number" min="1" value="'+(draft.need[r]||1)+'"></label>').join('')+'</div></div>':''))+
   box('<h2>Firmar como autoridad</h2>'+(own.length?help('Obtienes un solo archivo .sello-regla para entregar a los responsables. Comunícales tu huella por otra vía. Una regla firmada no se corrige: se firma una revisión mayor.')+
   pick('Key','Clave de la autoridad',own.map(k=>[k.alg,k.alg+' · '+k.fp.slice(0,8)+'…']))+input('RulePass','Frase de protección de tu clave','password')+btn('govRule','Firmar regla',1,'btn')
   :help('No hay ninguna clave activa en este navegador. Crea la tuya en Identidad. La regla que estás preparando se conserva mientras no cierres SELLO.'))+
   '<details><summary>Firmar en otro equipo</summary>'+help('Descarga '+ruleName+' y fírmalo en Proteger donde esté la clave de la autoridad. Entrega la regla junto a su .jws.')+btn('govSave','Descargar sin firmar',12)+'</details>')
 }
 function loader(){
  return box('<h2>Cargar la regla</h2>'+help('Selecciona el archivo .sello-regla que te entregó la autoridad, o la regla .json junto a su .jws. Si la autoridad ya está en tus emisores de confianza, puedes dejar la huella en blanco.')+
   input('Rule','Regla firmada','file','accept=".sello-regla,.json,.jws" multiple')+input('Auth','Huella de la autoridad')+btn('govLoad','Comprobar regla',2,'btn'))
 }
 function summary(){
  const r=rule.data
  return box(line('<h2>'+esc(r.scope)+' · revisión '+r.revision+'</h2>',tag(expired(r)?'Vencida según reloj local':'Regla autenticada',expired(r)?'warn':'ok'))+
   (rule.issuer?'<p>Autoridad según tu directorio · '+esc(rule.issuer)+'</p>':'')+'<p>Huella de la autoridad</p><code>'+esc(rule.fp)+'</code>'+(r.until?'<p>Vence · '+esc(r.until)+'</p>':'')+
   r.roles.map(x=>'<p><b>'+esc(x.name)+'</b> · '+x.need+' de '+r.members.filter(m=>m.role===x.name).length+' · '+r.members.filter(m=>m.role===x.name).map(m=>esc(m.name)).join(', ')+'</p>').join('')+
   '<div class="actions left">'+btn('govNext','Preparar nueva revisión',null,'link')+btn('govClose','Usar otra regla',null,'link')+'</div>')
 }
 const draftRule=()=>buildRule({...draft,roles:roles().map(name=>({name,need:draft.need[name]||1}))})
 const mine=()=>rule.data.members.map(m=>({...m,key:identity(m.alg)})).filter(m=>m.key?.fp===m.fp)
 function decide(){
  const own=mine()
  return box('<h2>Emitir mi decisión</h2>'+(own.length?help('Lee el documento antes de decidir. Tu decisión queda firmada y ligada a este archivo exacto y a esta regla.')+
   pick('Me','Responsable',own.map(m=>[m.fp,m.name+' · '+m.role]))+input('Doc','Documento','file')+pick('Choice','Decisión',[['aprobado','Aprobar'],['rechazado','Rechazar']])+
   input('Note','Observación · obligatoria al rechazar','text','maxlength="500"')+input('Pass','Frase de protección de tu clave','password')+btn('govSign','Firmar decisión',1,'btn')
   :help('Ninguna clave activa de este navegador figura en la regla. Para decidir, abre SELLO donde tengas tu clave. Puedes comprobar expedientes sin clave.')))
 }
 function check(){
  return box('<h2>Comprobar un expediente</h2>'+help('Selecciona el documento y todas las decisiones recibidas.')+input('File','Documento','file')+input('Acts','Decisiones (.sello-acto)','file','accept=".sello-acto" multiple')+btn('govCheck','Comprobar aprobaciones',2,'btn'))+
   (result?box(line('<h2>Resultado</h2>',tag({aprobado:'Aprobado según la regla',rechazado:'Rechazado',incompleto:'Faltan decisiones'}[result.state],{aprobado:'ok',rechazado:'bad',incompleto:'warn'}[result.state]))+
    '<p>'+esc(result.name)+'</p><code>'+esc(result.document.sha256)+'</code>'+(result.expired?'<p class="notice">La regla está vencida según el reloj de este equipo.</p>':'')+
    result.roles.map(r=>'<div class="section"><h3>'+esc(r.role)+' · '+r.approved.length+' de '+r.need+'</h3>'+[['Aprobó',r.approved],['Rechazó',r.refused],['Sin decisión',r.waiting]].filter(x=>x[1].length).map(([l,x])=>'<p>'+l+' · '+x.map(esc).join(', ')+'</p>').join('')+'</div>').join('')+
    result.acts.map(a=>'<details><summary>'+esc(a.file)+' · '+esc(a.status)+'</summary>'+(a.member?'<p>'+esc(a.member)+' · '+esc(a.role)+' · '+esc(a.decision)+'</p><p>Hora declarada · '+esc(a.at)+'</p>'+(a.note?'<p>'+esc(a.note)+'</p>':''):'')+'</details>').join('')+
    help('Las horas son las que declaró cada equipo. El resultado no acredita la identidad legal ni el orden de las decisiones. Una decisión que no te hayan entregado, incluido un rechazo, no aparece aquí.')+btn('govReport','Informe JSON',12)):'')
 }
 const body=()=>'<p id="gStatus" role="status"></p><div class="actions left">'+[['Use','Usar una regla'],['Make','Preparar una regla']].map(([k,l])=>'<button class="'+(mode===k?'btn':'outline')+'" data-action="govTab'+k+'" aria-pressed="'+(mode===k)+'">'+l+'</button>').join('')+'</div>'+(mode==='Make'?builder():rule?summary()+decide()+check():loader())
 const view=()=>'<h1>Gobierno</h1><p>Aprobaciones con roles separados, sin servidor · Piloto</p><div id="government">'+body()+'</div>'
 function status(msg){const n=$('#gStatus');if(n){n.textContent=msg;if(msg)n.scrollIntoView({block:'nearest'})}}
 function paint(msg=''){if($('#government')){$('#government').innerHTML=body();status(msg)}}
 function leave(){keep();epoch++;worker?.terminate();worker=null;busy=false;rule=result=null;mode='Use'}
 function keep(){
  if(!$('#gScope'))return
  draft.scope=$('#gScope').value.trim();draft.revision=Number($('#gRev').value);draft.until=$('#gUntil').value
  for(const x of document.querySelectorAll('.gNeed'))draft.need[x.dataset.role]=Number(x.value)
 }
 function ask(data){return new Promise((resolve,reject)=>{
  worker.onerror=()=>reject(Error('No se pudo iniciar el procesamiento local.'))
  worker.onmessage=({data:d})=>{if(d.progress!=null)return;d.error?reject(Error(d.error)):resolve(d.done)}
  worker.postMessage(data)
 })}
 const fileOf=id=>$('#g'+id).files[0]||(()=>{throw Error('Selecciona el documento.')})()
 async function load(){
  const list=Array.from($('#gRule').files),pin=$('#gAuth').value.trim(),find=x=>list.find(f=>f.name.toLowerCase().endsWith(x))
  const pack=find('.sello-regla'),doc=find('.json'),ev=find('.jws')
  if(!(list.length===1&&pack)&&!(list.length===2&&doc&&ev))throw Error('Selecciona un archivo .sello-regla, o la regla .json y su firma .jws.')
  if(pin&&!/^[\w-]{43}$/.test(pin))throw Error('Revisa los 43 caracteres de la huella.')
  if((pack||doc).size>(pack?1048576:262144)||(ev?.size>16384))throw Error('Regla demasiado grande.')
  const {raw,jws}=pack?readRuleFile(await pack.text()):{raw:await doc.text(),jws:(await ev.text()).trim()}
  let alg
  // Only a hint to choose the verifier. The key is bound by its fingerprint.
  try{alg=JSON.parse(atob(jws.split('.')[0].replace(/-/g,'+').replace(/_/g,'/'))).alg}catch{}
  if(!algs.includes(alg))throw Error('La firma de la regla es incompatible.')
  const r=judge(await ask({op:'verify',file:pack?new Blob([raw]):doc,ev:new Blob([jws]),alg,pin}),issuers(),pin)
  if(!r.valid||!r.bytesMatch||!r.known)throw Error('No se aceptó la regla. '+r.status+'.')
  const data=readRule(raw)
  await acceptRule(r.fp,data,r.hash)
  return ()=>{rule={data,hash:r.hash,fp:r.fp,issuer:r.emisor};result=null;return 'Regla comprobada.'}
 }
 async function signRule(){
  const key=identity($('#gKey').value),pass=$('#gRulePass').value
  $('#gRulePass').value=''
  if(!key)throw Error('Tu clave cambió. Vuelve a abrir Gobierno.')
  const raw=draftRule(),data=readRule(raw)
  if(expired(data))throw Error('La fecha de vencimiento ya pasó.')
  await ask({op:'unlock',password:pass,alg:key.alg,vault:key})
  const {jws,fp,hash}=await ask({op:'sign',file:new Blob([raw]),alg:key.alg})
  if(fp!==key.fp)throw Error('Tu clave cambió. Vuelve a abrir Gobierno.')
  await acceptRule(fp,data,hash,true)
  return ()=>{
   save('SELLO-revision-'+data.revision+'.sello-regla',buildRuleFile(raw,jws),'application/json')
   rule={data,hash,fp,issuer:''};result=null;mode='Use'
   return 'Regla firmada y cargada. Entrega el archivo .sello-regla y comunica tu huella por otra vía.'
  }
 }
 async function sign(){
  const me=mine().find(m=>m.fp===$('#gMe').value),doc=fileOf('Doc'),pass=$('#gPass').value
  $('#gPass').value=''
  if(!me)throw Error('Tu clave cambió. Vuelve a cargar la regla.')
  if(expired(rule.data))throw Error('La regla está vencida según el reloj de este equipo. Solicita una revisión.')
  const fields={rule:rule.hash,member:me.name,role:me.role,decision:$('#gChoice').value,note:$('#gNote').value.trim(),at:new Date().toISOString()}
  buildAct({...fields,document:{size:0,sha256:'A'.repeat(43)}})
  await ask({op:'unlock',password:pass,alg:me.alg,vault:me.key})
  const {sha256}=await ask({op:'compare',file:doc})
  const act=buildAct({...fields,document:{size:doc.size,sha256}})
  const {jws}=await ask({op:'sign',file:new Blob([act]),alg:me.alg})
  return ()=>{save(doc.name+'.'+me.fp.slice(0,8)+'.sello-acto',buildActFile(act,jws),'application/json');return 'Decisión firmada · '+fields.decision+'. Entrega el archivo .sello-acto junto al documento.'}
 }
 async function verify(){
  const doc=fileOf('File'),files=Array.from($('#gActs').files)
  if(files.length>400)throw Error('Selecciona hasta 400 decisiones.')
  const {sha256}=await ask({op:'compare',file:doc}),trusted=issuers(),acts=[],good=[]
  for(const f of files){
   const row={file:f.name};acts.push(row)
   try{
    if(f.size>65536)throw Error('Decisión demasiado grande.')
    const {raw,jws,act}=readActFile(await f.text())
    if(act.rule!==rule.hash)throw Error('Corresponde a otra regla o revisión')
    if(act.document.sha256!==sha256||act.document.size!==doc.size)throw Error('Corresponde a otro documento')
    const m=rule.data.members.find(m=>m.name===act.member&&m.role===act.role)
    if(!m)throw Error('El firmante no figura en la regla')
    const r=judge(await ask({op:'verify',file:new Blob([raw]),ev:new Blob([jws]),alg:m.alg,pin:m.fp}),trusted,m.fp)
    if(!r.valid||!r.bytesMatch||!r.known)throw Error(r.directorio==='retirado'?'Clave retirada en tu directorio':'La firma no corresponde a '+m.name)
    Object.assign(row,{status:'Válida',member:m.name,role:m.role,decision:act.decision,note:act.note,at:act.at})
    good.push(row)
   }catch(e){row.status=e.message}
  }
  const out={...evaluate(rule.data,good),name:doc.name,document:{size:doc.size,sha256},expired:expired(rule.data),acts}
  return ()=>{result=out;return good.length+' de '+files.length+' decisiones válidas.'}
 }
 async function action(action){
  if(!$('#government'))return
  const id=action.slice(3)
  if(busy)return status('Espera a que termine la operación anterior.')
  try{
   keep()
   if(id.startsWith('Tab')){mode=id.slice(3);return paint()}
   if(id==='Close'){rule=result=null;return paint()}
   if(id==='Next'){
    const r=rule.data
    draft={scope:r.scope,revision:r.revision+1,until:'',members:r.members.map(m=>({...m})),need:Object.fromEntries(r.roles.map(x=>[x.name,x.need]))}
    mode='Make';return paint('Revisa los responsables y descarga la nueva revisión.')
   }
   if(id==='Add'){
    const m={name:$('#gName').value.trim(),role:$('#gRole').value.trim(),alg:$('#gAlg').value,fp:$('#gFp').value.trim()}
    const members=[...draft.members,m]
    buildRule({scope:'x',revision:1,until:'',members,roles:[...new Set(members.map(x=>x.role))].map(name=>({name,need:1}))})
    draft.members=members;return paint(m.name+' añadido.')
   }
   if(id.startsWith('Drop')){draft.members.splice(Number(id.slice(4)),1);return paint()}
   if(id==='Save'){
    save(ruleName,draftRule(),'application/json');return status('Regla descargada. Falta la firma de la autoridad en Proteger.')
   }
   if(id==='Report')return save('SELLO-aprobacion.json',JSON.stringify({version:VERSION,estado:result.state,dependencia:rule.data.scope,revision:rule.data.revision,regla:rule.hash,autoridad:rule.fp,reglaVencida:result.expired,documento:result.document,roles:result.roles.map(r=>({rol:r.role,necesarias:r.need,aprobaron:r.approved,rechazaron:r.refused,pendientes:r.waiting})),decisiones:result.acts.map(({file,...a},i)=>({orden:i+1,...a})),informeFirmado:false,identidad:'sin acreditar',tiempo:'declarado'},null,2),'application/json')
   const run={Load:load,Rule:signRule,Sign:sign,Check:verify}[id]
   if(!run)return
   const start=epoch
   busy=true;status('Procesando en este equipo…');worker=new Worker(workerURL)
   try{
    const finish=await run()
    if(start===epoch)paint(finish())
   }finally{if(start===epoch){worker?.terminate();worker=null;busy=false}}
  }catch(e){status(e.message)}
 }
 return {view,action,leave}
}
