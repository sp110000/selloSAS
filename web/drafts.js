import {draftStore,explain} from './custody-store.js'
export function drafts(snapshot,restore){
 let session,notice='',timer,pending=0
 const update=msg=>{
  notice=msg
  const button=document.querySelector('[data-action=stauto]');if(button)button.textContent=session?'Detener autoguardado':'Activar autoguardado'
  const n=document.querySelector('#draftStatus')
  if(n)n.textContent=msg
 }
 function stop(msg='Autoguardado desactivado.'){
  clearTimeout(timer);session=null;update(msg)
 }
 function schedule(){
  clearTimeout(timer)
  timer=setTimeout(()=>stop('Autoguardado pausado por inactividad. Recupera el borrador para continuar.'),300000)
 }
 async function changed(){
  const s=session
  if(!s)return
  schedule()
  s.next=snapshot()
  if(s.saving)return
  s.saving=true;pending++;update('Guardando borrador cifrado…')
  try{
   while(s.next){
    const raw=s.next;s.next=null
    s.rev=await s.store.write(s.name,s.rev,raw)
   }
   if(session===s)update('Borrador cifrado guardado · '+new Date().toLocaleTimeString())
  }catch(e){if(session===s)stop('Cambios sin guardar. '+explain(e))}
  finally{s.saving=false;pending--}
 }
 function separate(){
  if(pending)throw Error('Espera a que termine el autoguardado.')
  if(session)stop('Nuevo proyecto. Activa el autoguardado si deseas conservarlo.')
 }
 window.addEventListener('beforeunload',e=>{if(pending){e.preventDefault();e.returnValue=true}})
 window.addEventListener('pagehide',()=>stop())
 function dialog(recover){
  if(pending)throw Error('Espera a que termine el autoguardado.')
  const d=document.createElement('dialog')
  d.id='draftDialog'
  d.innerHTML='<h2>'+(recover?'Recuperar borrador':'Nuevo borrador cifrado')+'</h2><p>Usa la bóveda que creaste en Custodia. Los borradores quedan en este navegador y no se incluyen en los respaldos. Guarda una versión en Custodia para archivarla.</p><label>Frase de la bóveda<input type="password" autocomplete="off"></label><p role="status"></p><div class="actions"><button>Cancelar</button><button class="btn">'+(recover?'Buscar':'Activar')+'</button></div>'
  document.body.append(d)
  const [cancel,ok]=d.querySelectorAll('button'),status=d.querySelector('[role=status]'),pass=d.querySelector('input')
  let store,select,timeout=setTimeout(()=>d.close(),120000)
  cancel.onclick=()=>d.close()
  d.onclose=()=>{clearTimeout(timeout);d.remove();store=null}
  ok.onclick=async()=>{
   ok.disabled=true;status.textContent='Procesando…'
   try{
    if(!store){
     const phrase=pass.value;pass.value=''
     store=await draftStore(phrase)
     if(!d.open)return
     if(recover){
      const keys=await store.list()
      const options=[]
      for(const key of keys){
       if(!d.open)return
       try{
        const {raw,time}=await store.open(key)
        options.push({time,key,title:JSON.parse(raw).name})
       }catch{}
      }
      if(!d.open)return
      select=document.createElement('select');select.setAttribute('aria-label','Borradores')
      for(const o of options.sort((a,b)=>b.time-a.time))select.add(new Option(o.title+' · '+new Date(o.time).toLocaleString()+' · '+o.key.slice(-6),o.key))
      pass.parentNode.replaceWith(select)
      status.textContent=options.length!==keys.length?'Hay borradores que no se pudieron autenticar.':options.length?'Abrir sustituirá el lienzo actual.':'Sin borradores.'
      ok.hidden=!options.length;ok.textContent='Abrir y continuar'
      return
     }
    }
    if(recover){
     const r=await store.open(select.value)
     if(!d.open)return
     restore(r.raw)
     session={store,name:r.name,rev:r.rev};schedule();update('Borrador recuperado · Autoguardado activo')
    }else{
     session={store,name:store.newName()};changed()
    }
    d.close()
   }catch(e){status.textContent=explain(e)}
   finally{ok.disabled=false}
  }
  d.showModal()
 }
 return {changed,separate,dialog,stop,get notice(){return notice},get active(){return !!session}}
}
