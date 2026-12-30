import {batchStore,explain} from './custody-store.js'
import {Zip,ZipPassThrough,strToU8} from 'fflate'

const limit=96*1024*1024
const ensure=(ok,msg)=>{if(!ok)throw Error(msg)}
async function execute(url,data){
 const w=new Worker(url)
 let timer
 try{
  return await new Promise((resolve,reject)=>{
   timer=setTimeout(()=>reject(Error('Tiempo de espera agotado.')),90000)
   w.onerror=()=>reject(Error('No se pudo iniciar el motor PDF.'))
   w.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data)
   w.postMessage(data)
  })
 }finally{clearTimeout(timer);w.terminate()}
}

// Emit one stored entry at a time. No second contiguous array for the ZIP.
async function pack(results,total){
 const chunks=[]
 let finished=false
 const z=new Zip((err,bytes,last)=>{
  if(err)throw err
  chunks.push(new Blob([bytes]));finished=last
 })
 function add(name,bytes){
  const entry=new ZipPassThrough(name)
  z.add(entry);entry.push(bytes,true)
 }
 const documents=[]
 for(const {file,record} of results){
  add(record.archivo,new Uint8Array(await file.arrayBuffer()))
  documents.push(record)
 }
 add('informe.json',strToU8(JSON.stringify({perfil:'PAdES B-B',informeFirmado:false,total,completo:documents.length===total,documentos:documents},null,2)))
 z.end()
 ensure(finished,'No se pudo completar el ZIP.')
 return new Blob(chunks,{type:'application/zip'})
}

export function batchPDF(url,save,generated){
 const d=document.createElement('dialog')
 d.id='batchPDF'
 d.innerHTML='<h2>Firma PDF por lotes</h2><p>Cada copia llevará una firma PAdES B-B. Revisa los archivos y confirma que tienes autorización para firmarlos todos.</p>'+
 (generated?'':'<label>Documentos PDF<input id="bpDocs" type="file" accept=".pdf" multiple></label>')+
 '<details><summary>Documentos seleccionados</summary><ol></ol></details>'+
 '<details id="bpStorage"><summary>Recuperación cifrada entre sesiones</summary><p>Usa la bóveda creada en Custodia. Guarda un lote por perfil antes de firmar. Los PDF quedarán cifrados en este navegador hasta que elimines el avance. No se incluyen en el respaldo de Custodia.</p><label>Frase de la bóveda<input type="password" id="bpVault" autocomplete="off"></label><div class="actions"><button id="bpEnable">Guardar lote cifrado</button><button id="bpRestore">Recuperar lote</button><button id="bpDelete" hidden>Eliminar avance</button></div></details><p id="bpState"></p>'+
 '<label>Certificado PKCS#12<input id="bpKey" type="file" accept=".p12,.pfx"></label>'+
 '<label>Contraseña<input type="password" id="bpPass" autocomplete="off"></label>'+
 '<label>Raíz X.509 opcional, confirmada por otra vía<input type="file" id="bpRoot" accept=".pem,.cer,.crt,.der"></label>'+
 '<label><input id="bpConsent" type="checkbox"> Autorizo firmar los documentos pendientes de este lote.</label>'+
 '<p role="status"></p><progress max="1" value="0"></progress><p class="hint">Sin recuperación activada, el avance se pierde al cerrar. No se consulta revocación ni se acredita la hora. El ZIP contiene copias en claro.</p>'+
 '<div class="actions"><button id="bpClose">Cerrar</button><button id="bpStart" class="btn">Firmar y verificar</button><button id="bpPartial" hidden>Descargar avance</button><button id="bpZip" hidden>Descargar ZIP</button></div>'
 const $=s=>d.querySelector(s),status=$('[role=status]'),progress=$('progress')
 const partial=$('#bpPartial'),start=$('#bpStart'),close=$('#bpClose'),zip=$('#bpZip'),key=$('#bpKey'),pass=$('#bpPass'),root=$('#bpRoot'),docs=$('#bpDocs'),consent=$('#bpConsent')
 let files=generated?[...generated]:[],results=[],busy=false,pause=false,bytes=0,archive
 let store=null,stale=false
 const phrase=$('#bpVault'),enable=$('#bpEnable'),restore=$('#bpRestore'),remove=$('#bpDelete')
 const state=$('#bpState')
 const report=s=>{status.textContent=s}
 function list(){
  $('ol').replaceChildren()
  for(const file of files){
   const li=document.createElement('li');li.textContent=file.name;$('ol').append(li)
  }
  progress.max=Math.max(1,files.length)
  consent.checked=false
  report(files.length+' documentos seleccionados.')
 }
 function clear(){
  pass.value=key.value=root.value='';consent.checked=false
 }
 function lock(value){
  busy=value
  for(const x of d.querySelectorAll('input'))x.disabled=value||!!archive
  if(docs&&(results.length||store))docs.disabled=true
  enable.disabled=value||!!store||!!results.length
  restore.disabled=value||!!store||!!results.length||!!generated
  remove.hidden=!store
  remove.disabled=value
  phrase.disabled=value||!!store||!!results.length
  partial.hidden=value||!results.length||!!archive
  start.disabled=value||stale
  close.textContent=value?'Pausar al terminar el documento':'Cerrar'
 }
 d.addEventListener('change',e=>{
  e.stopPropagation()
  if(e.target===docs&&!store&&!results.length){files=Array.from(docs.files);list()}
  if(e.target!==consent)consent.checked=false
 })
 d.addEventListener('drop',e=>{e.stopPropagation();e.preventDefault()})
 async function storage(action){
  if(busy)return
  const secret=phrase.value
  phrase.value='';clear();lock(true);close.disabled=true
  try{
   if(action==='remove'){
    if(!confirm('¿Eliminar permanentemente el avance cifrado de este navegador? Las descargas se conservan.'))return
    await store.remove();store=null
    state.textContent='Avance eliminado. Solo se conserva esta sesión.'
    return
   }
   const candidate=await batchStore(secret)
   if(action==='create'){
    if(!files.length||files.some(f=>!/[.]pdf$/i.test(f.name))||files.reduce((a,f)=>a+f.size+65536,0)>limit){
     report('Selecciona un lote de PDF de hasta 96 MiB incluida la reserva para firmas.');return
    }
    report('Cifrando copias locales…')
    await candidate.create(files)
    files=(await candidate.open()).map(e=>e.file)
   }else{
    report('Autenticando el avance y revisando las firmas…')
    const restored=await candidate.open()
    const completed=restored.filter(e=>e.record)
    for(const {file,record} of completed){
     const check=await execute(url,{mode:'verify',file})
     ensure(check.covered&&check.digest===record.sha256&&check.records.at(-1)?.fp===record.certificado,'Firma incompatible.')
    }
    const recovered=completed.length===restored.length?await pack(completed,restored.length):null
    files=restored.map(e=>e.file);results=completed
    bytes=results.reduce((a,r)=>a+r.file.size,0)
    docs.value='';list();progress.value=results.length
    if(recovered){archive=recovered;zip.hidden=false;start.hidden=true}
    else if(results.length)start.textContent='Reanudar'
   }
   store=candidate
   state.textContent='Recuperación cifrada activa · '+results.length+' de '+files.length
   report(archive?'Lote completo. Puedes descargarlo.':'Revisa la lista y autoriza los pendientes con el certificado correspondiente.')
  }catch(e){report(explain(e))}
  finally{lock(false);close.disabled=false}
 }
 enable.onclick=()=>storage('create')
 restore.onclick=()=>storage('restore')
 remove.onclick=()=>storage('remove')
 async function run(){
  if(busy)return
  const pfx=key.files[0],ca=root.files[0],password=pass.value
  try{
   ensure(files.length&&files.every(f=>/\.pdf$/i.test(f.name)),'Selecciona archivos PDF.')
   ensure(files.length<=65534&&files.slice(results.length).reduce((n,f)=>n+f.size+65536,bytes)<=limit,'Divide el lote. El presupuesto de memoria para los PDF es 96 MiB.')
   ensure(pfx&&password&&consent.checked,'Selecciona el certificado, escribe la contraseña y confirma la autorización.')
   pause=false;lock(true);clear()
   while(results.length<files.length){
    const n=results.length,file=files[n],first=results[0]?.record
    report('Firmando '+(n+1)+' de '+files.length+' · '+file.name)
    const signed=await execute(url,{mode:'sign',file,pfx,ca,password,expectedSigner:first?.certificado,expectedRoot:first?.raiz})
    const name='firmado-'+String(n+1).padStart(5,'0')+'.pdf'
    const copy=new File([signed.out],name,{type:'application/pdf'})
    ensure(bytes+copy.size<=limit,'Se alcanzó el límite de 96 MiB. Divide el lote.')
    const check=await execute(url,{mode:'verify',file:copy,ca})
    const last=check.records.at(-1)
    ensure(check.covered&&check.digest===signed.digest&&last&&last.fp===signed.records.at(-1).fp&&check.records.length===signed.records.length,'No coincide la segunda verificación.')
    const item={file:copy,record:{archivo:name,original:file.name,sha256:check.digest,certificado:last.fp,raiz:check.root,confianza:last.trust,firmas:check.records.length,revocacion:check.revocation,tiempo:check.time}}
    if(store){
     try{await store.advance(n,copy,item.record)}
     catch(e){stale=true;state.textContent='No se guardó este documento. Cierra y recupera la última revisión confirmada.';throw Error(explain(e))}
     state.textContent='Avance cifrado · '+(n+1)+' de '+files.length
    }
    results.push(item)
    progress.value=results.length;bytes+=copy.size
    if(pause&&results.length<files.length){report('Pausa · '+results.length+' de '+files.length+'. Vuelve a seleccionar el mismo certificado y la misma raíz para continuar.');return}
   }
   archive=await pack(results,files.length)
   zip.hidden=false;start.hidden=true
   const first=results[0].record
   report(results.length+' PDF firmados y verificados. '+first.confianza+'. SHA-256 del certificado '+first.certificado)
  }catch(e){
   report((results.length<files.length?'Documento '+(results.length+1)+' · ':'')+e.message+' · '+results.length+' verificados.')
  }finally{
   if(busy)start.textContent=results.length?'Reanudar':'Firmar y verificar'
   lock(false)
  }
 }
 partial.onclick=async()=>{
  if(busy||!results.length)return
  lock(true);close.disabled=true
  try{save('SELLO-PAdES-parcial.zip',await pack(results,files.length),'application/zip')}
  catch(e){report(e.message)}
  finally{close.disabled=false;lock(false)}
 }
 zip.onclick=()=>save('SELLO-PAdES.zip',archive,'application/zip')
 close.onclick=()=>{
  if(busy){pause=true;close.disabled=true;return}
  if(!store&&results.length&&!archive&&!confirm('Se perderán los PDF firmados de este lote incompleto que no hayas descargado. ¿Cerrar?'))return
  d.close()
 }
 start.onclick=async()=>{try{await run()}finally{close.disabled=false}}
 d.oncancel=e=>{e.preventDefault();close.click()}
 d.onclose=()=>{clear();phrase.value="";store=null;d.remove()}
 document.body.append(d);list();lock(false);d.showModal()
}
