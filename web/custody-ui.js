import {Vault,audit,explain} from './custody-store.js'

export function createCustody({$,esc,box,btn,help,save}){
 let vault,backup,reader,timer,busy=false,epoch=0,mode='Open'
 const button=(id,label,icon,main=false)=>btn('cust'+id,label,icon,main?'btn':'outline')
 const input=(id,label,type='text',attrs='')=>'<label>'+label+'<input id="v'+id+'" type="'+type+'" autocomplete="off" '+attrs+'></label>'
 const control=(label,value)=>'<p>'+label+'<code>'+esc(value)+'</code></p>'
 function journal(events){
  const docs=new Map(events.filter(e=>e.id).map(e=>[e.id,e]))
  return '<h2>Registro de operaciones · '+events.length+'</h2>'+help('Hora del dispositivo en UTC. El nombre del responsable es declarado.')+
   events.slice().reverse().map(e=>{
    const f=docs.get(e.target||e.id)
    return '<details><summary>'+e.seq+' · '+esc(e.action)+' · '+esc(e.at)+(f?' · '+esc(f.name)+' · v'+f.version:'')+'</summary>'+
     control('Responsable',e.custodian)+(f?control('Documento',f.doc)+control('SHA-256 · base64url',f.sha256):'')+
     (e.until?control('Revisión',e.until):'')+(e.note?control('Nota',e.note):'')+control('Evento anterior',e.previous||'Inicio')+'</details>'
   }).join('')
 }
 function locked(){
  const create=mode==='Create',restore=mode==='Restore',check=mode==='Audit'
  const options={Open:'Abrir',Create:'Crear',Restore:'Restaurar',Audit:'Auditar'}
  return box('<div class="actions left">'+Object.entries(options).map(([k,l])=>button('Tab'+k,l,null,k===mode)).join('')+'</div><hr>'+
   (check?input('File','Registro firmado (.jws)','file')+input('Pin','Huella pública del custodio obtenida por separado'):
    (restore?input('File','Respaldo cifrado (.sello-vault)','file'):create?input('Who','Responsable','text','maxlength="100"'):'')+
    input('Pass','Frase de acceso'+(create?' · mínimo 16 caracteres':''),'password'))+
   (create?input('Confirm','Repetir frase','password')+help('Sin la frase no hay recuperación. Guarda el respaldo cifrado y su control en lugares separados.'):
    input('Tip',restore?'Control del respaldo · obligatorio':check?'Control de una auditoría anterior o del último evento · opcional':'Control del último evento · opcional')+help(check?'Con el control que guardaste en tu última auditoría se comprueba que el historial de entonces sigue intacto. Guarda el nuevo para la próxima.':'Sin un control independiente no se puede saber si el registro es el más reciente.'))+
    button(mode,options[mode]+(check?' registro':' bóveda'),8,true))+
    (reader?box(control('Control del registro',reader.tip)+journal(reader.events)):'')+
    help('Una bóveda por perfil y origen. El navegador puede borrar sus datos. Evita el modo privado. La conservación local no garantiza inmutabilidad ni acredita identidad o fecha.')
 }
 function unlocked(){
  const files=vault.files,latest=new Map(files.map(f=>[f.doc,f]))
  return box('<div class="line"><h2>'+esc(vault.events[0].custodian)+'</h2>'+button('Lock','Bloquear',8)+'</div>'+
   help(latest.size+(latest.size===1?' documento · ':' documentos · ')+files.length+(files.length===1?' versión':' versiones')+' · Bloqueo tras 5 minutos de inactividad')+
   '<div class="actions left">'+button('Check','Revisar integridad',2)+button('Backup','Generar respaldo',4,true)+'</div>'+
   (backup?control('Control del último respaldo generado · guárdalo por separado',backup)+button('Control','Descargar control del respaldo'):'')+
   help('Conserva una copia externa después de cada cambio. Necesitarás la frase y el control correspondiente para restaurarla en un perfil vacío.'))+
   box('<h2>Archivar documento</h2><div class="modes"><label>Destino<select id="vDoc"><option value="">Nuevo documento</option>'+
   [...latest.values()].map(f=>'<option value="'+esc(f.doc)+'">Nueva versión de '+esc(f.name)+' · #'+f.seq+'</option>').join('')+'</select></label>'+
   input('Date','Revisión de conservación · opcional (UTC)','date')+'</div>'+
   help('Los plazos se pueden ampliar. Sin fecha, la conservación es indefinida. No hay borrado automático.')+
   input('Note','Nota de ingreso · opcional','text','maxlength="500"')+
   '<div class="drop">'+input('File','Arrastra o selecciona uno o varios archivos','file','multiple')+help('Varios archivos se guardan como documentos nuevos en una sola operación. Si algo falla no se guarda ninguno.')+button('Add','Cifrar y guardar',8,true)+'</div>')+
   (files.length?box('<h2>Versiones conservadas</h2>'+files.slice().reverse().map(f=>{
    const date=vault.until(f)
    return '<details><summary>#'+f.seq+' · '+esc(f.name)+' · v'+f.version+' · '+f.size+' bytes</summary>'+
     control('Documento',f.doc)+control('SHA-256 · base64url',f.sha256)+
     (date?control('Revisión',date)+input('Until'+f.seq,'Nueva fecha','date')+button('Extend'+f.seq,'Ampliar plazo'):'')+
     button('Get'+f.seq,'Descargar original sin cifrar',12)+'</details>'
   }).join('')):'')+
   box('<h2>Auditoría independiente</h2>'+control('Huella pública del custodio',vault.fingerprint)+control('Control actual',vault.tip)+
    help('El registro firmado expone nombres, notas, fechas y huellas en claro. Comparte la huella pública por otro canal. El auditor no necesita la frase ni los documentos.')+
    button('Log','Exportar registro firmado')+journal(vault.events))
 }
 const body=()=>'<p id="vStatus" role="status"></p>'+(vault?unlocked():locked())
 const view=()=>'<h1>Custodia</h1><p>Bóveda local cifrada · Piloto</p><div id="custody">'+body()+'</div>'
 function status(msg){
  const node=$('#vStatus')
  if(node){node.textContent=msg;if(msg)node.scrollIntoView({block:'nearest'})}
 }
 function paint(msg=''){if($('#custody')){$('#custody').innerHTML=body();status(msg)}}
 function lock(){
  clearTimeout(timer);epoch++;vault=backup=reader=null;mode='Open';paint()
 }
 function touch(){
  if(!vault&&!reader)return
  clearTimeout(timer);timer=setTimeout(lock,300000)
 }
 window.addEventListener('pagehide',lock)
 for(const event of ['keydown','pointerdown','scroll'])window.addEventListener(event,touch,{passive:true})
 function drop(files){
  if(busy)return
  if(!vault||!files.length)return status('Abre la bóveda y arrastra los archivos.')
  $('#vFile').files=files;touch()
 }
 async function action(action){
  if(!$('#custody'))return
  const id=action.slice(4)
  if(id==='Lock')return lock()
  if(busy)return status('Espera a que termine la operación anterior.')
  if(id.startsWith('Tab')){reader=null;mode=id.slice(3);return paint()}
  const start=epoch,file=$('#vFile')?.files[0],tip=$('#vTip')?.value.trim(),v=vault
  busy=true;touch();status('Procesando en este equipo…')
  if(reader){reader=null;$('#custody').querySelectorAll('.box')[1]?.remove()}
  let msg=''
  try{
   if(!v){
    if(id==='Audit'){
     if(!file||file.size>33554432)return status('Selecciona un registro de hasta 32 MiB.')
     const pin=$('#vPin').value.trim()
     const result=await audit(await file.text(),pin,tip,true)
     if(start!==epoch)return
     const later=result.events.length-result.known
     reader=result;msg='Firma y secuencia válidas. '+(!tip?'Sin control externo no se sabe si faltan eventos finales.':later?'Continúa sin cambios el historial hasta el evento '+result.known+'. Hay '+later+(later===1?' evento posterior.':' eventos posteriores.'):'El control es el último evento.')+' Contenido de los archivos sin examinar.'
    }else{
     const pass=$('#vPass').value;$('#vPass').value=''
     if(id==='Create'&&pass!==$('#vConfirm').value){$('#vConfirm').value='';return status('Las frases no coinciden.')}
     if(id==='Create')$('#vConfirm').value=''
     const result=id==='Create'?await Vault.create(pass,$('#vWho').value):id==='Restore'?await Vault.restore(file,pass,tip):await Vault.open(pass,tip)
     if(start!==epoch)return
     vault=result;msg=id==='Restore'?'Respaldo restaurado y verificado.':'Registro abierto. Usa Revisar integridad para comprobar los archivos.'
    }
   }else if(id==='Add'&&$('#vFile').files.length>1){
    if($('#vDoc').value)return status('Para una nueva versión selecciona un solo archivo.')
    const list=Array.from($('#vFile').files)
    // Locking the vault before the final write abandons the whole operation.
    const saved=await v.addMany(list,$('#vDate').value,$('#vNote').value.trim(),(i,n)=>{
     if(start===epoch){touch();status(i<n?'Cifrando '+(i+1)+' de '+n+'…':'Guardando '+n+' documentos…')}
     return start===epoch
    })
    if(!saved)return
    msg=list.length+' documentos guardados y verificados.'
   }else if(id==='Add'){
    await v.add(file,$('#vDoc').value,$('#vDate').value,$('#vNote').value.trim());msg='Versión guardada y verificada.'
   }else if(id==='Check'||id==='Backup'){
    const blob=await v.verify(id==='Backup')
    if(start!==epoch)return
    if(blob){backup=v.tip;save('SELLO-respaldo.sello-vault',blob)}
    msg=blob?'Respaldo generado. Guarda su control por separado.':'Integridad comprobada en '+v.files.length+' versiones.'
   }else if(id==='Control'){status('Control del respaldo generado.');return save('SELLO-control.txt',backup,'text/plain')}
   else if(id==='Log'){status('Registro preparado.');return save('SELLO-registro.jws',v.token,'application/jose')}
   else{
    const f=v.files.find(e=>e.seq===Number(id.match(/\d+$/)?.[0]))
    if(id.startsWith('Extend')){await v.extend(f,$('#vUntil'+f.seq).value);msg='Plazo ampliado.'}
    else if(id.startsWith('Get')){
     const blob=await v.extract(f)
     if(start!==epoch)return
     save(f.name,blob);msg='Original verificado y preparado para descarga.'
    }
   }
   if(start===epoch){paint(msg);touch()}
  }catch(e){if(start===epoch)status(explain(e))}
  finally{busy=false}
 }
 return {view,action,lock,drop}
}
