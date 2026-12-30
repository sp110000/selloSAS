import {VERSION} from './version.js'
import {inventoryName,buildInventory,readInventory,compareInventory} from './inventory.js'
import {issuers,approve,retire,judge,exportIssuers,importIssuers,issuersName} from './trust.js'
import {createGovernment} from './government-ui.js'
import {studio} from './studio.js'
import {createCustody} from './custody-ui.js'
import {lab as createLab} from './forensic-ui.js'
import {readQR,downloadQR,reference} from './qr.js'
import {reportPDF} from './report.js'
import {pdfUI} from './pdf-ui.js'
import {icons,waves} from './art.js'
import {zipSync,strToU8} from 'fflate'
const $=s=>document.querySelector(s)
const app=$('#app'), dialog=$('#dialog')
const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[n]+'"/></svg>'
const emblem=URL.createObjectURL(new Blob([Uint8Array.from(atob($('#logo').src.split(',')[1]),c=>c.charCodeAt(0))],{type:'image/png'}))
const seal='<img class="seal" src="'+emblem+'" alt="Santander y paisajes colombianos">'
const btn=(id,label,i,style='outline')=>'<button class="'+style+'" data-action="'+id+'">'+(i==null?'':icon(i))+label+'</button>'
const line=(a,b)=>'<div class="line">'+a+b+'</div>'
const tag=(msg,level='neutral')=>'<span class="pill '+level+'">'+esc(msg)+'</span>'
const box=x=>'<div class="box pad">'+x+'</div>'
const keyView=k=>'<h3>'+esc(k.alg)+'</h3><code>'+esc(k.fp)+'</code>'
const help=x=>'<p class="hint">'+x+'</p>'
const storage={
 get(k,f){try{return JSON.parse(localStorage.getItem('sello1:'+k))??f}catch{return f}},
 set(k,v){localStorage.setItem('sello1:'+k,JSON.stringify(v))}
}
const workerURL=URL.createObjectURL(new Blob([ENGINE],{type:'text/javascript'}))
const pages=['Inicio','Proteger','Verificar','Comparar','Identidad','Resultados','Ajustes','Firma PDF','Forense','Custodia','Estudio','Gobierno']
const ids=[0,1,2,3,5,6,7,12,3,4,icons.length,icons.length+1]
icons.push("M4 20h16M5 16v-3l5-2V8a4 4 0 1 1 4 0v3l5 2v3Z","M3 21h18M12 3 3 8v2h18V8ZM6 10v8M10 10v8M14 10v8M18 10v8")
const pdf=pdfUI({$,btn,box,help,esc,title:(...args)=>title(...args),tag,line,save,dialog})
const lab=createLab({$,esc,box,btn,help,save,pdf})
const mark='<svg class="spmark" viewBox="0 0 48 48" aria-label="SELLO"><path d="M9 37V6h20l10 10v22H25M29 6v10h10" stroke="currentColor" fill="none" stroke-width="3.5" stroke-linejoin="round"/><path d="m13 25 7 7 20-19M5 41h14" stroke="#ff6a13" fill="none" stroke-width="5" stroke-linecap="round"/></svg>'
const editor=studio({$,btn,save,pdf,send:(f,n)=>{if(n===1)files=[];nav(n);add(Array.isArray(f)?f:[f])}})
const custody=createCustody({$,esc,box,btn,help,save})
const government=createGovernment({$,esc,box,btn,help,line,tag,save,workerURL,identity:a=>keys().find(k=>k.alg===a&&!k.retired)})
const algs=['Ed25519','ML-DSA-65']
let page=0,alg=storage.get('alg',algs[0]),dark=storage.get('dark',false),files=[],rows=[],busy=false,paused=false,worker,abort,warning='',pin='',offset=0,inventory=false,ref=''
if(!algs.includes(alg))alg=algs[0]
const validKey=k=>k&&algs.includes(k.alg)&&typeof k.fp==='string'&&/^[\w-]{43}$/.test(k.fp)&&
 (k.retired===true||(typeof k.token==='string'&&k.token.length<4096&&k.token.split('.').length===5))
let corrupt=false
function keys(){
 try{
  const raw=localStorage.getItem('sello1:keys')
  const list=raw===null?[]:JSON.parse(raw)
  if(!Array.isArray(list)||!list.every(validKey)||algs.some(a=>list.filter(k=>k.alg===a&&!k.retired).length>1))throw Error()
  return list
 }catch{corrupt=true;return []}
}
function revision(){
 const v=JSON.stringify(keys())
 if(corrupt)throw Error('Almacén inaccesible o dañado. No se sobrescribió. Comprueba los permisos y tu copia de seguridad.')
 return v
}
let shown
async function commitKeys(prev,next){
 if(!navigator.locks)throw Error('El navegador no permite coordinar cambios de claves. Usa un navegador compatible.')
 await navigator.locks.request('sello-keys',()=>{
  if(cancelled||revision()!==prev)throw Error('El almacén cambió o se canceló la operación. Vuelve a revisar tus claves.')
  storage.set('keys',next)
 })
}
const current=()=>keys().find(k=>k.alg===alg&&!k.retired)
let qr=null
function nav(n){if(page===11)government.leave();if(page===10)editor.leave();if(page===9)custody.lock();if(page===8)lab.clear();qr=null;if(page===7)pdf.clear();page=n;warning='';render();window.scrollTo(0,0)}
function themes(){return '<div class="seg">'+['Claro','Oscuro'].map((x,i)=>'<button aria-label="'+x+'" aria-pressed="'+(!!i===dark)+'" data-action="theme'+i+'">'+icon(9+i)+'<span>'+x+'</span></button>').join('')+'</div>'}
function profile(){return '<label>Perfil de protección<select id="profile">'+algs.map((a,i)=>'<option '+(alg===a?'selected':'')+' value="'+a+'">'+['Estándar · Ed25519','Poscuántico · ML-DSA-65'][i]+'</option>').join('')+'</select></label>'}
const title=(t,p)=>'<h1>'+t+'</h1><p>'+p+'</p>'
const password='<label>Frase de protección<input type="password" id="password" autocomplete="off" spellcheck="false"></label>'
function directory(){
 let list
 try{list=issuers()}catch(e){return box('<h2>Emisores de confianza</h2><p class="notice">'+esc(e.message)+'</p>')}
 return box('<h2>Emisores de confianza</h2>'+help('Registra la huella de quien te envía documentos después de confirmarla en persona, por teléfono o en un directorio oficial. No uses la huella que llega junto al documento. Se guarda solo en este navegador y sirve para el perfil elegido arriba.')+
 '<label>Nombre del emisor<input id="tName" maxlength="80" autocomplete="off"></label><label>Huella pública<input id="tFp" autocomplete="off" spellcheck="false"></label><label>Cómo confirmaste la huella<input id="tVia" maxlength="160" placeholder="Llamada al número oficial, entrega presencial" autocomplete="off"></label>'+
 '<label><input type="checkbox" style="width:auto" id="tOk"> Confirmé la huella completa por una vía distinta de la del documento</label>'+btn('trustAdd','Aprobar emisor',2)+
 list.map((e,i)=>'<div class="section">'+line('<div><h3>'+esc(e.name)+'</h3><p>'+esc(e.alg)+' · '+esc(e.at.slice(0,10))+' · '+esc(e.via)+'</p><code>'+esc(e.fp)+'</code></div>',tag(e.retired?'Retirado':'Aprobado',e.retired?'neutral':'ok'))+(e.retired?'':btn('trustDrop'+i,'Retirar confianza',null,'link'))+'</div>').join('')+
 '<details class="section"><summary>Compartir o recuperar el directorio</summary>'+help('Exporta la lista y fírmala en Proteger. Quien la reciba necesita '+issuersName+', su firma .jws y tu huella confirmada por otra vía. La lista muestra en claro los nombres y las vías de confirmación.')+
 (list.length?btn('trustExport','Exportar directorio',12):'')+
 '<label>Directorio y su firma<input type="file" id="tFiles" accept=".json,.jws" multiple></label><label>Huella de quien firmó el directorio<input id="tSigner" autocomplete="off" spellcheck="false"></label>'+help('Usa el perfil elegido arriba. Los emisores que hayas retirado aquí siguen retirados.')+btn('trustImport','Importar directorio')+'</details>')
}
function identity(){
 return title('Identidad','Estas claves solo están disponibles en este navegador.')+box('<div class="modes">'+profile()+'</div><p>Usa una frase única de al menos 16 caracteres. La necesitarás para cada lote.</p><p class="notice">Guarda una copia cifrada tras crear la clave y conserva la frase por separado. Si pierdes la frase no hay recuperación. Evita la navegación privada.</p><div class="section">'+password+'<label>Repite la frase<input id="confirm" type="password" autocomplete="off"></label></div>'+btn('create',current()?'Rotar clave':'Crear clave',8,'btn'))+
 keys().map((k,i)=>box(line('<div>'+keyView(k)+'</div>',tag(k.retired?'Retirada localmente':'Disponible',k.retired?'neutral':'ok'))+'<div class="actions left">'+btn('public'+i,'Guardar huella',12)+(k.retired?'':btn('backup'+i,'Copia cifrada',8)+btn('retire'+i,'Retirar',null,'link'))+'</div>')).join('')+
 box('<h2>Restaurar una clave</h2>'+help('Selecciona la copia cifrada del perfil elegido. Introduce su frase original arriba, una sola vez. Confirma la huella que guardaste por separado. No se reemplazarán claves activas ni se reactivarán claves retiradas aquí.')+'<label>Copia de SELLO<input type="file" id="backup" accept=".sello-key"></label><label>Huella esperada<input id="expected" autocomplete="off" spellcheck="false"></label>'+btn('restore','Restaurar',8))+directory()+
 help('Comparte la huella por una vía distinta de la usada para enviar el documento. El nombre del emisor no queda acreditado por una clave local.')
}
const offline=()=>location.protocol==='https:'?'<a class="offline" download="SELLO.html" href="./SELLO.html">Descargar para usar sin internet</a>':''
function home(){return offline()+title('Protección documental','Protege, verifica y compara archivos en tu equipo.')+'<div class="hero">'+waves()+btn('zoom',mark,null,'sealbtn')+'<h2>Arrastra aquí tus archivos</h2><p>O elige una acción para seleccionarlos</p><div class="actions">'+btn('page1','Proteger',8,'btn')+btn('page2','Verificar',2)+btn('page3','Comparar',3)+btn('page7','Firma PDF',12)+btn('page10','Estudio',ids[10])+'</div></div>'+
 line('<h2>Actividad de esta sesión</h2>',rows.length?btn('page5','Ver resultados',11,'link'):'')+
 (rows.length?preview(rows.slice(-3).reverse()):box(line('<div>'+icon(2)+'<h3>Todo se procesa en tu equipo</h3><p>Conserva el original y su archivo de firma juntos. Puedes comprobarlos sin conexión.</p></div>',btn('page4','Mis claves',5,'link'))))+
 help('La firma permite detectar cambios posteriores. No impide que alguien edite una copia.')}
const received=()=>page===2&&files.some(f=>f.name===inventoryName)
function selection(){
 let note=['','Se generará una evidencia .sello.jws por archivo sin modificar el original.','Selecciona un PDF firmado o un documento con su firma .jws. Para lotes conserva los nombres originales.','Selecciona dos archivos para comparar todos sus bytes mediante SHA-256.'][page]
 const k=current()
 return title(['','Proteger archivos','SELLO Verifica','Comparar archivos'][page],note)+
 '<div class="drop"><h2>Arrastra archivos aquí</h2><div class="actions">'+btn('pick','Seleccionar archivos',12)+(page===3?'':btn('folder','Carpeta',13))+'</div>'+help('Los archivos se leen localmente. Las carpetas incluyen subcarpetas.')+'</div>'+
 line('<h2>'+files.length+' seleccionados</h2>',files.length?btn('clear','Quitar todos',null,'link'):'')+
 (files.length?'<div class="box">'+files.slice(0,8).map((f,i)=>'<div class="detail">'+line('<div class="doc">'+icon(12)+esc(f.webkitRelativePath||f.name)+'</div>',btn('remove'+i,'Quitar',null,'link'))+'</div>').join('')+(files.length>8?'<div class="detail">Y '+(files.length-8)+' más</div>':'')+'</div>':'')+
 (page===3?box(line('<div><h3>SELLO Forense</h3><p>Revisa páginas, cifras y mapas de cambios.</p></div>',btn('openLab','Análisis forense',3))):'')+
 (page===2?box('<h3>Verificación con QR</h3>'+help('Opcional. Carga una foto o captura del código de SELLO. El QR no acredita al emisor.')+
 '<input hidden type="file" id="qrImage" accept="image/png,image/jpeg,image/webp">'+btn('readQR','Leer QR de imagen',12)+
 (qr?btn('clearQR','Quitar QR',null,'link')+help({ED:'Ed25519 · El código incluye la firma. Selecciona solo el original.',ML:'ML-DSA-65 · Añade el original y la firma .jws que identifica el código.',PDF:'PDF · Añade el documento firmado que identifica el código.'}[qr.type]):'')):'')+
 (page===2&&files.length===1&&/\.pdf$/i.test(files[0].name)&&(!qr||qr.type==='PDF')?box('Se comprobarán las firmas integradas. Puedes volver a verificar con una raíz institucional en Firma PDF.'):(page===3?'':box('<div class="modes">'+profile()+'</div>'+(page===1?(k?'<div class="section">'+keyView(k)+'</div><div class="section">'+password+'<label><input type="checkbox" style="width:auto" id="resume"> Recuperar lote y guardar avances en este navegador</label>'+help('Opcional. Conserva firmas y huellas hasta borrarlas en Ajustes. Si se interrumpe, vuelve a seleccionar los archivos y activa esta opción.')+'<label><input type="checkbox" style="width:auto" id="inventory" '+(inventory?'checked':'')+'> Añadir inventario firmado del conjunto</label><label>Referencia del envío (opcional)<input id="ref" maxlength="120" value="'+esc(ref)+'" placeholder="Expediente, folio o entrega" autocomplete="off"></label>'+help('El inventario permite al receptor saber si falta, sobra o cambió algún archivo. Contiene los nombres y la referencia en claro.')+'</div>': '<p>Crea una clave para este perfil antes de firmar.</p>'+btn('page4','Crear identidad',5,'link')):(received()?'<div class="section"><h3>Inventario detectado</h3>'+help('Añade todos los archivos recibidos. Se comprobará primero la firma del inventario y después si el conjunto está completo.')+'</div>':'')+'<div class="section"><label>Huella del emisor (opcional)<input id="pin" value="'+esc(pin)+'" placeholder="Huella confirmada por otra vía" autocomplete="off"></label>'+help('Si apruebas al emisor en Identidad no hace falta repetir su huella. Sin una huella independiente solo se comprueban los bytes y la firma. El perfil debe corresponder al elegido por el emisor.')+'</div>'))))+
 '<div class="actions left">'+(page===1&&!k?'':btn('run',['','Firmar archivos','Verificar ahora','Comparar ahora'][page],ids[page],'btn'))+(page===1?btn('page4','Identidad',5,'link'):'')+'</div>'
}
function preview(list){return '<div class="box">'+list.map(r=>'<div class="detail">'+line('<div class="doc">'+icon(12)+esc(r.name)+'</div>',tag(r.status,r.level))+'</div>').join('')+'</div>'}
function results(){
 const signed=rows.filter(r=>r.jws)
 return title('Resultados','Los resultados de la última operación se conservan hasta cerrar o realizar otra operación.')+
 (rows.length?'<div class="actions left">'+(signed.length?btn('all',signed.length===1?'Descargar firma':'Descargar firmas ZIP',12,'btn'):'')+btn('print','Informe PDF',12)+btn('report','Informe JSON',12)+btn('erase','Limpiar',null,'link')+'</div>'+
 help('El informe omite nombres y rutas. Contiene huellas digitales. '+(signed.length>1?'Descomprime el ZIP antes de verificar. Los originales se conservan aparte.':''))+
 rows.slice(offset,offset+40).map((r,i)=>box(line('<div class="doc">'+icon(12)+esc(r.name)+'</div>',tag(r.status,r.level))+
 (r.jws?btn('save'+(i+offset),'Guardar .jws',null,'link')+btn('qr'+(i+offset),'Guardar QR',12)+help(r.alg==='Ed25519'?'El QR incluye la evidencia. Envía también el original.':'El QR identifica la firma. Envía también el original y el .jws.'):'')+
 (r.content?btn('inventoryFile','Guardar inventario',12):'')+(r.alias?help('En el inventario figura como '+esc(r.alias)):'')+(r.emisor?help('Emisor según tu directorio · '+esc(r.emisor)):'')+(r.ref?help('Referencia declarada · '+esc(r.ref)):'')+
 (r.qr?help('QR cotejado · '+esc(r.qr)):'')+
 (r.hash||r.fp?'<details class="section"><summary>Seguridad criptográfica</summary>'+
 (r.fp?'<p>Perfil · '+esc(r.alg)+' · SELLO JWS v1</p><p>Huella de clave pública</p><code>'+esc(r.fp)+'</code>':'')+
 (r.valid!=null?'<p>Firma · '+(r.valid?'Válida':'Inválida')+'</p><p>Integridad · '+esc(r.integrity)+'</p><p>Confianza · '+(r.directorio?'Emisor '+r.directorio+' en tu directorio':r.known?'Huella indicada coincidente':'Sin confirmar')+'</p>':'')+
 (r.hash?'<p>SHA-256 del archivo · Base64URL</p><code>'+esc(r.hash)+'</code>':'')+
 '<p>Identidad legal y fecha sin acreditar. Certificado no incluido. Revocación sin evaluar.</p></details>':''))).join('')+
 line(offset?btn('prev','Anterior'):'',offset+40<rows.length?btn('next','Siguiente'):'')+
 '<p>Una diferencia puede indicar que se eligió otro archivo. No demuestra fraude.</p>':box('Aún no hay resultados.'))
}
function settings(){return title('Ajustes','SELLO · Edición local '+VERSION)+box(line('<h3>Apariencia</h3>',themes()))+box('<h2>Datos locales</h2><p>Las claves se guardan cifradas en este perfil del navegador. Los originales no se suben. La recuperación opcional guarda evidencias sin originales.</p><p>Firma PDF integra la firma en el documento. Proteger genera evidencias separadas. No se consulta la revocación en línea.</p>'+btn('purge','Borrar avances de lotes')+btn('licenses','Licencias de software',12,'link'))}
function render(){
 shown=JSON.stringify(keys())
 if(corrupt)warning='Almacén local inaccesible o dañado. Se bloqueó la escritura de claves. Aún puedes verificar archivos.'
 document.body.className=dark?'dark':''
 app.innerHTML='<aside><div class="brand">'+mark+'SELLO</div><div class="group">ESPACIO DE TRABAJO</div>'+[0,10,1,7,2,3,8,9,11,4,5,6].map(i=>(i===9?'<div class="group">GESTIÓN</div>':i===6?'<div class="end">':'')+btn('page'+i,pages[i],ids[i],i===page?'active':'')).join('')+'<small>SELLO · '+VERSION+'<br>La confianza deja huella.</small></div></aside><main><header><div class="flex crumb">'+icon(ids[page])+pages[page]+'</div><select id="mobile" aria-label="Pantalla">'+pages.map((v,i)=>'<option '+(page===i?'selected':'')+'>'+v+'</option>').join('')+'</select><div class="flex"><span class="tag">'+icon(8)+'Modo local</span>'+themes()+'</div></header><section class="content">'+[home,selection,selection,selection,identity,results,settings,pdf.view,lab.view,custody.view,editor.view,government.view][page]()+'<p id="warning" class="notice" role="alert">'+esc(warning)+'</p></section></main>'
}
function show(html,zoom=false){dialog.className=zoom?'zoom':'';dialog.innerHTML=html+btn('close','Cerrar',null,'link');dialog.showModal()}
function progress(){dialog.className='';dialog.innerHTML='<h2 id="progress">Procesando en el equipo</h2><progress max="1"></progress><p id="detail" aria-live="polite"></p>'+btn('pause','Pausar')+btn('stop','Cancelar',null,'link');dialog.showModal()}
function ask(data){return new Promise((resolve,reject)=>{
 abort=()=>reject(Error('Operación cancelada.'))
 worker.onerror=()=>reject(Error('No se pudo iniciar el procesamiento local.'))
 worker.onmessage=({data:d})=>{
  if(d.progress!=null){$('progress').value=d.progress;return}
  if(d.error)reject(Error(d.error));else resolve(d.done)
 }
 worker.postMessage(data)
})}
function tasks(){
 if(!files.length)throw Error('Selecciona al menos un archivo.')
 if(page===3&&files.length!==2)throw Error('Selecciona exactamente dos archivos.')
 if(page!==2){
  if(page===1&&new Set(files.map(f=>f.name.toLowerCase())).size!==files.length)throw Error('Hay archivos con el mismo nombre. Sepáralos en lotes para evitar confusiones.')
  return files.map(file=>({file}))
 }
 if(qr?.type==='ED'&&alg!=='Ed25519'||qr?.type==='ML'&&alg!=='ML-DSA-65')throw Error('El QR no corresponde al perfil seleccionado. Verifica el algoritmo con el emisor.')
 if(qr?.type==='ED'){
  if(files.length!==1)throw Error('Selecciona únicamente el original para este QR.')
  return [{file:files[0],ev:new Blob([qr.value])}]
 }
 if(qr?.type==='ML'&&files.length!==2)throw Error('Este QR requiere el documento y su .jws.')
 if(qr?.type==='PDF')throw Error('Este QR requiere un único PDF firmado.')
 const originals=files.filter(f=>!f.name.toLowerCase().endsWith('.jws')), sigs=files.filter(f=>f.name.toLowerCase().endsWith('.jws'))
 if(!originals.length)throw Error('Falta el original para comprobar la firma .jws.')
 if(originals.length===1&&sigs.length===1)return [{file:originals[0],ev:sigs[0]}]
 const map=new Map(sigs.map(f=>[f.name,f]))
 if(map.size!==sigs.length||new Set(originals.map(f=>f.name)).size!==originals.length)throw Error('Nombres repetidos. Verifica estos archivos por separado.')
 const jobs=originals.map(file=>{const ev=map.get(file.name+'.sello.jws');if(ev)map.delete(ev.name);return {file,ev}})
 if(map.size)throw Error('Hay firmas sin pareja. Utiliza el nombre original seguido de .sello.jws.')
 return jobs
}
let cancelled=false,trusted=[]
async function turn(i,total,name){
 while(paused&&!cancelled)await new Promise(r=>setTimeout(r,120))
 if(cancelled)return false
 $('#progress').textContent='Archivo '+(i+1)+' de '+total
 $('#detail').textContent=name
 $('progress').value=0
 return true
}
// The signature of the inventory is settled before any of its content is used.
const verified=async data=>judge(await ask({op:'verify',...data,alg,pin}),trusted,pin)
async function review(){
 const named=n=>files.filter(f=>f.name===n)
 const [doc,...more]=named(inventoryName),[ev,...others]=named(inventoryName+'.sello.jws')
 const jws=files.filter(f=>/\.jws$/i.test(f.name)&&f!==ev),originals=files.filter(f=>!/\.jws$/i.test(f.name)&&f!==doc)
 const sigs=new Map(jws.map(f=>[f.name,f]))
 if(more.length||others.length||sigs.size!==jws.length||new Set(originals.map(f=>f.name)).size!==originals.length)throw Error('Nombres repetidos. Selecciona solo los archivos de un envío.')
 if(!ev)throw Error('Falta la firma del inventario, '+inventoryName+'.sello.jws.')
 if(doc.size>33554432)throw Error('Inventario demasiado grande.')
 if(!await turn(0,originals.length+1,doc.name))return
 const head={name:doc.name,...await verified({file:doc,ev})}
 rows.push(head)
 if(!head.valid||!head.bytesMatch||((pin||head.directorio)&&!head.known)){
  warning='No se aceptó el inventario. El resto de los archivos no se evaluó.';return
 }
 head.status='Revisión interrumpida';head.level='warn'
 const data=readInventory(await doc.text())
 head.ref=data.ref
 const list=[]
 for(const [i,file] of originals.entries()){
  if(!await turn(i+1,originals.length+1,file.name))return
  const row={name:file.name},own=sigs.get(file.name+'.sello.jws')
  sigs.delete(file.name+'.sello.jws')
  try{
   if(own)Object.assign(row,await verified({file,ev:own}))
   else row.hash=(await ask({op:'compare',file})).sha256
  }catch(e){if(cancelled)return;row.status=e.message;row.level='bad'}
  rows.push(row);list.push({name:file.name,size:file.size,sha256:row.hash})
 }
 const {states,missing}=compareInventory(data.files,list)
 const text={incluido:'Incluido en el inventario',distinto:'Distinto del inventario',ajeno:'No figura en el inventario',renombrado:'Incluido con otro nombre'}
 let issues=missing.length
 states.forEach(({state,alias},i)=>{
  const row=rows[i+1]
  row.inventario=state
  if(alias)row.alias=alias
  // A failed individual signature stays visible above the inventory result.
  const failed=row.level==='bad',foreign=row.fp&&row.fp!==head.fp
  if(state!=='incluido'||failed||foreign)issues++
  if(failed&&state!=='distinto')return
  row.status=text[state]+(foreign?' · firma de otra clave':'')
  row.level=state==='distinto'?'bad':state==='incluido'&&!foreign&&head.known?'ok':'warn'
 })
 for(const e of missing)rows.push({name:e.name,status:'Falta',level:'bad',inventario:'ausente',esperado:e.sha256})
 const count=s=>states.filter(x=>x.state===s).length
 const total=data.files.length
 head.status=issues?'Conjunto con diferencias · '+count('incluido')+' de '+total:'Conjunto completo · '+total+' de '+total+(head.known?'':' · clave desconocida')
 head.level=issues?'bad':head.known?'ok':'warn'
 if(issues)warning='Incluidos '+count('incluido')+' · Faltan '+missing.length+' · Distintos '+count('distinto')+' · Con otro nombre '+count('renombrado')+' · Fuera del inventario '+count('ajeno')+(count('indeterminado')?' · Sin evaluar '+count('indeterminado'):'')+(sigs.size?' · Firmas sin archivo '+sigs.size:'')
}
async function importDirectory(){
 const list=Array.from($('#tFiles').files),doc=list.find(f=>/\.json$/i.test(f.name)),ev=list.find(f=>/\.jws$/i.test(f.name)),signer=$('#tSigner').value.trim()
 if(list.length!==2||!doc||!ev)throw Error('Selecciona el directorio .json y su firma .jws.')
 if(!/^[\w-]{43}$/.test(signer))throw Error('Escribe la huella completa de quien firmó el directorio.')
 if(doc.size>8388608)throw Error('Directorio demasiado grande.')
 const known=issuers()
 busy=true;cancelled=paused=false
 try{
  worker=new Worker(workerURL);progress()
  const r=judge(await ask({op:'verify',file:doc,ev,alg,pin:signer}),known,signer)
  if(!r.valid||!r.bytesMatch||!r.known)throw Error('No se importó. '+r.status+'.')
  const text=await doc.text()
  if(cancelled)throw Error('Operación cancelada.')
  const c=await importIssuers(text,signer)
  warning='Directorio importado · '+c.added+' aprobados · '+c.retired+' retirados · '+c.kept+' sin cambios.'
 }finally{worker?.terminate();worker=null;busy=false;dialog.close()}
 render()
}
async function restore(){
 const f=$('#backup').files[0],pass=$('#password').value,fp=$('#expected').value.trim()
 if(current())throw Error('Este perfil ya tiene una clave activa.')
 if(!f||f.size>8192||!pass||!/^[\w-]{43}$/.test(fp))throw Error('Revisa la copia, la frase y la huella de 43 caracteres.')
 const prev=revision()
 if(prev!==shown||keys().some(k=>k.fp===fp))throw Error('Almacén modificado o clave retirada en este navegador.')
 busy=true;cancelled=false
 try{
  const data=JSON.parse(await f.text())
  if(data.type!=='sello.key.v1'||!validKey(data)||data.retired||data.alg!==alg||data.fp!==fp)throw Error('Copia, perfil o huella incorrectos.')
  const vault={alg,fp,token:data.token}
  worker=new Worker(workerURL);progress()
  await ask({op:'unlock',password:pass,alg,vault})
  await commitKeys(prev,[vault,...JSON.parse(prev)])
  warning='Clave restaurada y huella comprobada.'
 }catch(e){if(e instanceof SyntaxError)throw Error('Formato de copia incorrecto.');throw e}
 finally{worker?.terminate();worker=null;busy=false;dialog.close();render()}
}
async function operate(create){
 if(busy)return
 const prevKeys=create||page===1?revision():null
 if(prevKeys!==null&&shown!==prevKeys)throw Error('Las claves cambiaron. Actualiza la página.')
 const pass=$('#password')?.value
 if(create){
  if(!pass||pass.length<16||pass!==$('#confirm').value)throw Error('Las frases deben coincidir y tener al menos 16 caracteres.')
  if(current()&&!confirm('¿Rotar la clave? La anterior se retirará localmente y dejará de usarse para firmar.'))return
 }
 if(page===2&&files.length===1&&/\.pdf$/i.test(files[0].name)&&(!qr||qr.type==='PDF')){
  const file=files[0],expected=qr?.value
  nav(7)
  $('#pdfMode').value='verify';pdf.change($('#pdfMode'));add([file])
  return pdf.action('pdfRun',expected)
 }
 const check=!create&&received()
 if(check&&qr)throw Error('Quita el QR para revisar un inventario.')
 trusted=[]
 let note=''
 if(!create&&page===2)try{trusted=issuers()}catch(e){note=e.message}
 const list=create||check?[]:tasks()
 const wanted=!create&&page===1&&inventory
 // Reject unusable names before asking for any signature.
 if(wanted)buildInventory(ref.trim(),list.map(({file})=>({name:file.name,size:file.size,sha256:'A'.repeat(43)})))
 if(page===2&&pin&&!/^[\w-]{43}$/.test(pin))throw Error('Revisa los 43 caracteres de la huella.')
 if(rows.some(r=>r.jws)&&!create&&!confirm('Los resultados actuales se sustituirán. ¿Ya guardaste las firmas necesarias?'))return
 busy=true;cancelled=paused=false;warning=note
 try{
  worker=new Worker(workerURL)
  progress()
  if(create){
   const v=await ask({op:'create',password:pass,alg})
   const prev=keys().map(k=>k.alg===alg?{alg:k.alg,fp:k.fp,retired:true}:k)
   await commitKeys(prevKeys,[v,...prev])
   warning='Clave creada en este navegador. Comparte solo la huella pública.'
   return
  }
  const vault=current(), resume=page===1&&$('#resume')?.checked
  if(page===1)await ask({op:'unlock',password:pass,alg,vault})
  rows=[];offset=0
  if(check)try{await review()}catch(e){if(!cancelled)warning=e.message}
  for(const [i,{file,ev}] of list.entries()){
   if(!await turn(i,list.length,file.name))break
   try{
    if(page===2&&!ev){
     if(qr)throw Error('Falta la firma .jws asociada al código.')
     rows.push({name:file.name,status:'Sin evidencia de firma separada',level:'warn'});continue
    }
    let key
    if(resume){
     const meta=new TextEncoder().encode(JSON.stringify([file.name,file.size]))
     const id=new Uint8Array(await crypto.subtle.digest('SHA-256',meta))
     if(cancelled)break
     key='checkpoint:'+vault.fp+':'+btoa(String.fromCharCode(...id))
    }
    if(page===2&&qr?.type==='ML'){
     if(!ev||ev.size>16384||await reference(await ev.arrayBuffer())!==qr.value)throw Error('El QR no corresponde a la firma seleccionada.')
     if(cancelled)break
    }
    const result=page===2?await verified({file,ev}):await ask({op:page===1?'sign':'compare',file,alg,cached:key&&storage.get(key)})
    if(page===1&&revision()!==prevKeys){warning='Clave modificada durante el lote. Operación detenida.';break}
    if(key)try{storage.set(key,result.jws)}catch{warning='Sin espacio para recuperar todo el lote. Descarga las firmas ahora.'}
    if(page===2&&qr)result.qr=qr.type==='ML'?'Referencia de la firma coincidente':'Firma leída del QR'
    rows.push({name:file.name,...result})
   }catch(e){if(cancelled)break;rows.push({name:file.name,status:e.message,level:'bad'})}
  }
  if(wanted&&!cancelled){
   if(rows.length===list.length&&rows.every(r=>r.jws)){
    const content=buildInventory(ref.trim(),rows.map((r,i)=>({name:r.name,size:list[i].file.size,sha256:r.hash})))
    try{
     const signed=await ask({op:'sign',file:new Blob([content]),alg})
     if(revision()!==prevKeys)throw Error('Clave modificada durante el lote.')
     rows.push({name:inventoryName,...signed,status:'Inventario firmado',content})
    }catch(e){if(!cancelled)warning='No se generó el inventario. '+e.message}
   }else warning=(warning+' No se generó el inventario porque algún archivo no se firmó.').trim()
  }
  if(page===3)for(const r of rows)if(r.sha256){
   r.hash=r.sha256
   const complete=rows.length===2&&rows.every(v=>v.sha256)
   const same=complete&&rows[0].sha256===rows[1].sha256
   r.status=!complete?'Sin comparación':same?'Contenido coincidente':'Contenido diferente'
   r.level=same?'ok':'warn'
  }
  if(cancelled)warning='Cancelado. Se conservan los resultados terminados.'
  if(rows.length){page=5;qr=null}
 }finally{worker?.terminate();worker=null;busy=false;dialog.close();render();scrollTo(0,0)}
}
function save(name,bytes,type='application/octet-stream'){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([bytes],{type}));a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function download(r){save(r.name+'.sello.jws',r.jws)}
function add(list){
 if(busy||pdf.active||!list.length)return
 if(page===7){
  if(list.length!==1||!list[0].name.toLowerCase().endsWith('.pdf')){ $('#warning').textContent='Arrastra un solo PDF.';return }
  const dt=new DataTransfer();dt.items.add(list[0]);$('#pdfFile').files=dt.files;pdf.clear();return
 }
 if(![1,2,3].includes(page)){files=[];page=list.some(f=>/\.jws$/i.test(f.name))?2:1}
 files=files.concat(list);warning='';render()
}
function stop(){cancelled=true;paused=false;abort?.();worker?.terminate()}
async function action(id){
 if(id.startsWith('st')&&page===10&&id!=='stop')return editor.action(id)
 if(id.startsWith('gov'))return government.action(id)
 if(id.startsWith('cust'))return custody.action(id)
 if(id==='openLab'){nav(8);if(files.length&&files.length<=2)lab.add(files);return}
 if(id.startsWith('lab'))return lab.action(id)
 if(id.startsWith('pdf'))return pdf.action(id)
 if(pdf.active)return
 let n=Number(id.match(/\d+$/)?.[0])
 if(id==='stop')return stop()
 if(id==='pause'){paused=!paused;$('[data-action="pause"]').textContent=paused?'Reanudar':'Pausar';$('#detail').textContent=paused?'Pausa al terminar el archivo actual.':'Reanudando';return}
 if(busy)return
 if(id==='readQR')return $('#qrImage').click()
 if(id==='clearQR'){qr=null;warning='';return render()}
 if(id.startsWith('qr')){
  const r=rows[n]
  return downloadQR(r.alg==='Ed25519'?'ED:'+r.jws:'ML:'+await reference(r.jws),save)
 }
 if(id==='print'){
  const items=rows.map(r=>({profile:r.alg||'Archivo',lines:[r.status,
   ...(r.valid==null?[]:['Firma · '+(r.valid?'Válida':'Inválida'),'Integridad · '+r.integrity,'Confianza · '+(r.directorio?'Emisor '+r.directorio+' en el directorio local':r.known?'Coincide con la clave indicada':'Sin confirmar')]),
   ...(r.qr?[r.qr]:[]),...(r.fp?['Huella de clave pública',r.fp]:[]),...(r.hash?['SHA-256 del archivo · Base64URL',r.hash]:[]),...(r.esperado?['SHA-256 esperado · Base64URL',r.esperado]:[])]}))
  return reportPDF(pdf.workerURL,items,save)
 }
 if(id.startsWith('theme')){dark=!!n;document.body.className=dark?'dark':'';document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.action==='theme'+n));try{storage.set('dark',dark)}catch{}return}
 if(id.startsWith('page'))return nav(n)
 if(id==='close')return dialog.close()
 if(id==='purge'){
  for(const k of Object.keys(localStorage))if(k.startsWith('sello1:checkpoint:'))localStorage.removeItem(k)
  warning='Avances eliminados.';return render()
 }
 if(id==='licenses')return show('<pre>'+esc(NOTICES)+'</pre>')
 if(id==='zoom')return show(seal,true)
 if(id==='folder'||id==='pick')return $(id==='pick'?'#picker':'#folder').click()
 if(id==='restore')return restore()
 if(id.startsWith('backup')||id.startsWith('retire')||id.startsWith('public')){
  if(revision()!==shown)throw Error('Las claves cambiaron. Recarga la página.')
  if(id.startsWith('backup')){
   const {alg,fp,token}=keys()[n]
   if(confirm('Esta copia cifrada contiene tu clave privada. No la compartas. Una retirada local no anula otras copias. ¿Guardar?'))
    save('SELLO-'+alg+'-'+fp.slice(0,8)+'.sello-key',JSON.stringify({type:'sello.key.v1',alg,fp,token}))
   return
  }
 }
 if(id==='create'||id==='run')return operate(id==='create')
 if(id==='clear'){files=[];qr=null}
 if(id.startsWith('remove'))files.splice(n,1)
 if(id==='erase'){rows=[];files=[];offset=0}
 if(id==='prev')offset-=40
 if(id==='next')offset+=40
 if(id.startsWith('public'))return save('SELLO-huella.txt',keys()[n].fp,'text/plain')
 if(id.startsWith('retire')){
  const a=keys(),k=a[n]
  if(!confirm('¿Eliminar definitivamente esta clave privada? La retirada solo afecta a este navegador.'))return
  a[n]={fp:k.fp,alg:k.alg,retired:true}
  cancelled=false;await commitKeys(shown,a)
 }
 if(id.startsWith('save'))return download(rows[n])
 if(id==='report')return save('SELLO-informe.json',JSON.stringify({version:VERSION,horaLocal:new Date().toString(),identidad:'sin acreditar',tiempo:'sin acreditar',revocacion:'sin evaluar',resultados:rows.map(({name,jws,content,alias,ref,emisor,...r},i)=>({orden:i+1,...r}))},null,2),'application/json')
 if(id==='trustExport')return save(issuersName,exportIssuers(),'application/json')
 if(id==='trustImport')return importDirectory()
 if(id==='trustAdd'){
  if(!$('#tOk').checked)throw Error('Confirma que cotejaste la huella por una vía independiente.')
  await approve({alg,fp:$('#tFp').value,name:$('#tName').value,via:$('#tVia').value})
  warning='Emisor aprobado en este navegador para '+alg+'.';return render()
 }
 if(id.startsWith('trustDrop')){
  const e=issuers()[n]
  if(!e||e.fp!==$('[data-action='+id+']').closest('.section').querySelector('code').textContent)throw Error('El directorio cambió. Vuelve a abrir Identidad.')
  if(!confirm('¿Retirar la confianza en '+e.name+'? Sus firmas se señalarán como retiradas en este navegador.'))return
  await retire(e.alg,e.fp);warning='Confianza retirada.';return render()
 }
 if(id==='inventoryFile')return save(inventoryName,rows.find(r=>r.content).content,'application/json')
 if(id==='all'){
  const selected=rows.filter(r=>r.jws)
  if(selected.length===1)return download(selected[0])
  const entries=Object.create(null)
  for(const r of selected){if(/[\\/:]/.test(r.name))throw Error('Nombre incompatible con ZIP. Guarda individualmente.');entries[r.name+'.sello.jws']=strToU8(r.jws);if(r.content)entries[r.name]=strToU8(r.content)}
  return save('SELLO-firmas.zip',zipSync(entries,{level:0}),'application/zip')
 }
 warning='';render()
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b)action(b.dataset.action).catch(err=>{warning=err.message;$('#warning').textContent=warning;$('#warning').scrollIntoView({block:'nearest'})})})
document.addEventListener('change',e=>{
 const x=e.target
 if(page===10&&x.id!=='mobile')return editor.change(x).catch(e=>{$('#warning').textContent=e.message})
 if((page===9||page===11)&&x.id!=='mobile')return
 if(page===8&&x.id!=='mobile'){
  if(x.id==='match')lab.action('labPage').catch(e=>{$('#warning').textContent=e.message})
  else if(x.id!=='blend')lab.change()
  return
 }
 if(page===7&&x.id!=='mobile')return pdf.change(x)
 if(x.id==='qrImage'){
  const file=x.files[0];if(!file)return
  qr=null
  $('[data-action=run]').disabled=true
  $('#warning').textContent='Leyendo el QR en este equipo…'
  readQR(file).then(value=>{
   if(!x.isConnected||x.files[0]!==file)return
   qr=value;warning=''
   const selected={ED:'Ed25519',ML:'ML-DSA-65'}[qr.type]
   if(selected&&selected!==alg)warning='El QR indica '+selected+'. Confirma este perfil solo si coincide con el esperado.'
   render()
  }).catch(err=>{if(x.isConnected){warning=err.message;render()}})
  return
 }
 if(x.id==='inventory')inventory=x.checked
 if(x.id==='profile'){warning='';alg=x.value;pin='';try{storage.set('alg',alg)}catch{}render()}
 if(x.id==='mobile')nav(x.selectedIndex)
 if(x.files&&x.id!=='backup'&&x.id!=='tFiles'){add(Array.from(x.files));x.value=''}
})
document.addEventListener('input',e=>{if(e.target.id==='blend')lab.action('labOverlay');if(e.target.id==='ref')ref=e.target.value;if(e.target.id==='pin')pin=e.target.value.trim()})
dialog.oncancel=()=>{if(pdf.active)pdf.action('pdfStop');else if(busy)stop()}
window.addEventListener('storage',e=>{
 if(e.key==='sello1:keys'||e.key===null){
  if(pdf.active||page===8||page===9||page===11)return
  if(busy){stop();return}
  warning='Claves modificadas en otra ventana. Revisa la identidad seleccionada.';render()
 }
})
document.ondragover=e=>{e.preventDefault();$('.content').classList.add('drag')}
document.ondragleave=e=>{if(!e.relatedTarget)$('.content').classList.remove('drag')}
document.ondrop=e=>{e.preventDefault();$('.content').classList.remove('drag');page===11?($('#warning').textContent='Usa los selectores de Gobierno.'):page===10?($('#warning').textContent='Usa el selector de Estudio.'):page===9?custody.drop(e.dataTransfer.files):page===8?lab.add(Array.from(e.dataTransfer.files),e.target):add(Array.from(e.dataTransfer.files))}
if(window.top!==window.self||!window.isSecureContext){
 app.textContent='Abre SELLO directamente en una ventana segura con HTTPS o desde el archivo local.'
}else render()
