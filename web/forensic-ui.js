import {Investigation} from './forensic.js'
import {reportPDF} from './report.js'
export function lab({$,esc,box,btn,help,save,pdf}){
 let timer,job,index=0,serial=0,current
 function clear(){
  clearTimeout(timer);serial++;job?.close();job=null;current=null
  if($('#analysis'))$('#analysis').replaceChildren()
 }
 const select=(id,label)=>'<label class="drop">'+label+'<input type="file" id="'+id+'" accept=".pdf,.png,.jpg,.jpeg,.bmp,.webp,.txt,.md,.log,.csv,.json,.xml"></label>'
 function view(){return '<h1>SELLO Forense</h1><p>Localiza diferencias entre un original y una copia. Los dos archivos permanecen en este equipo.</p>'+
 '<div class="pair">'+select('original','1 · Original')+select('candidate','2 · Copia a revisar')+'</div>'+
 '<label><input id="useOCR" type="checkbox"> Leer páginas sin texto con OCR en español</label>'+
 help('PDF, imágenes y texto UTF-8. Arrastra dos archivos juntos o elígelos por separado. El OCR es aproximado y tarda más.')+
 '<div class="actions left">'+btn('labRun','Analizar cambios',3,'btn')+btn('labSwap','Intercambiar')+btn('labClear','Limpiar',null,'link')+'</div>'+
 '<p role="status" id="stage"></p><div id="analysis"></div>'}
 function change(){
  clear();$('#labBusy')?.remove();$('[data-action=labRun]').disabled=false;$('#stage').textContent=''
 }
 function add(list,target){
  if(!list.length||list.length>2){$('#stage').textContent='Selecciona un original y una copia.';return}
  const slots=list.length===2?['original','candidate']:[target?.closest('.drop')?.querySelector('input')?.id||($('#original').files.length?'candidate':'original')]
  slots.forEach((id,i)=>{const t=new DataTransfer();t.items.add(list[i]);$('#'+id).files=t.files})
  change()
 }
 const label=r=>'Original '+(r.a?r.a.n+1:'—')+' · Copia '+(r.b?r.b.n+1:'—')+' · '+r.status
 function summary(){
  const [a,b]=job.sources.map(x=>x.info),same=a.sha256===b.sha256
  const different=job.rows.filter(r=>r.status!=='Sin cambios observados').length
  index=Math.max(0,job.rows.findIndex(r=>r.status!=='Sin cambios observados'))
  $('#analysis').innerHTML=box('<h2>'+(same?'Huellas SHA-256 coincidentes':'Los archivos tienen bytes diferentes')+'</h2><p>'+different+' de '+job.rows.length+' registros con diferencias de contenido o posición.</p>'+
   '<details><summary>Huellas y metadatos</summary>'+[a,b].map((m,i)=>'<h3>'+(i?'Copia':'Original')+'</h3><code>'+esc(m.sha256)+'</code><pre>'+esc(JSON.stringify({...m,sha256:undefined},null,2))+'</pre>').join('')+'</details>'+
   '<div class="actions left">'+btn('labReport','Informe PDF',12)+btn('labJSON','Datos JSON',12)+'</div>'+
   help('El análisis visual no verifica firmas. Los metadatos y los informes pueden contener información personal. Una diferencia no prueba fraude.'))+
   '<label class="section">Páginas comparadas<select id="match">'+job.rows.map((r,i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+esc(label(r))+'</option>').join('')+'</select></label><div id="inspection"></div>'+
   help('Se emparejan coincidencias exactas de representación y texto. El resto se empareja por orden. Las páginas repetidas o modificadas pueden producir correspondencias ambiguas.')
 }
 async function inspect(){
  const token=++serial,row=job.rows[index]
  current=null
  const out=$('#inspection')
  out.innerHTML='<p>Preparando vista…</p>'
  const v=await job.visual(row)
  if(token!==serial)return
  current=v
  const ocr=[row.a,row.b].map((p,i)=>p?.confidence!=null?'<p>OCR '+(i?'copia':'original')+' · confianza media del motor '+p.confidence+'/100'+(!p.text?' · Sin texto reconocido':'')+'</p>':'').join('')
  const size=p=>p?.width?p.width+' × '+p.height:'—'
  const visual=v.a||v.b
  const text=row.a?.text||row.b?.text
  out.innerHTML=(visual?box('<h3>'+(row.count!=null?row.count.toLocaleString('es-CO')+' píxeles distintos':esc(row.status))+'</h3>'+
   help('Resolución comparada · '+size(row.a)+' / '+size(row.b)+(row.bounds?' · Extremos en píxeles desde arriba a la izquierda ['+row.bounds.join(', ')+']':''))+
   '<div class="actions left">'+(v.map?btn('labMap','Mapa')+btn('labOverlay','Superponer'):'')+(v.a?btn('labA','Original'):'')+(v.b?btn('labB','Copia'):'')+(v.map?btn('labPNG','Guardar mapa',12,'link'):'')+'</div>'+
   '<label id="blendBox" hidden>Opacidad de la copia<input type="range" id="blend" value="50" min="0" max="100"></label><div id="picture"></div>'+
   help('Rojo indica cambios en el renderizado. El marco abarca todas las diferencias. La escala, el color y la alineación pueden influir. Máximo aproximado de 4 megapíxeles por página.')):'')+
   box('<h3>'+(row.numeric?'Cambios numéricos detectados':row.textChanged?'Texto diferente':'Comparación de texto')+'</h3>'+ocr+
    (text?'<p><del>Original</del> · <ins>Copia</ins></p><pre id="words"></pre>':help('Sin texto disponible. Para escaneos activa el OCR.'))+
    (ocr?help('Reconocimiento aproximado. Confirma las cifras en el original.'):'')) 
  if(visual)picture(v.map?'labMap':v.a?'labA':'labB')
  if(text){
   const frag=document.createDocumentFragment()
   const parts=job.details(row)
   for(const part of parts){
    const node=document.createElement(part.added?'ins':part.removed?'del':'span')
    node.textContent=part.value;frag.append(node)
   }
   $('#words').append(frag)
   if(parts.partial)$('#words').before('Vista parcial por tamaño o complejidad. Se muestran hasta 30.000 caracteres de cada texto.')
  }
 }
 function picture(id){
  const {a,b,map}=current
  $('#blendBox').hidden=id!=='labOverlay'
  if(id==='labOverlay'){
   const both=document.createElement('canvas');both.width=map.width;both.height=map.height
   const ctx=both.getContext('2d');ctx.drawImage(a,0,0);ctx.globalAlpha=Number($('#blend').value)/100;ctx.drawImage(b,0,0)
   $('#picture').replaceChildren(both)
  }else $('#picture').replaceChildren(id==='labMap'?map:id==='labA'?a:b)
 }
 async function run(){
  const files=[$('#original').files[0],$('#candidate').files[0]]
  if(!files.every(Boolean))throw Error('Selecciona los dos archivos.')
  change()
  $('#warning').textContent=''
  const stage=$('#stage')
  function watchdog(){
   clearTimeout(timer)
   timer=setTimeout(()=>{if(job===task){change();stage.textContent='Proceso interrumpido tras dos minutos sin avance.'}},120000)
  }
  const task=job=new Investigation(files,$('#useOCR').checked,t=>{if(job===task){stage.textContent=t;watchdog()}})
  watchdog()
  $('[data-action=labRun]').disabled=true
  stage.textContent='Calculando huellas SHA-256…'
  stage.insertAdjacentHTML('afterend','<div id="labBusy"><progress></progress>'+btn('labCancel','Cancelar')+'</div>')
  try{
   await task.run()
   if(task!==job)return
   stage.textContent='Análisis completado.'
   summary();await inspect()
  }catch(e){
   if(task!==job)return
   change()
   stage.textContent='No se pudo completar el análisis. '+(e.name==='PasswordException'?'Se requiere un PDF sin cifrar.':e.message.slice(0,175))
  }finally{
   if(job===task){clearTimeout(timer);$('#labBusy')?.remove();$('[data-action=labRun]').disabled=false}
  }
 }
 async function action(id){
  if(id==='labRun')return run()
  if(id==='labClear'){change();$('#original').value=$('#candidate').value='';$('#warning').textContent='';return}
  if(id==='labCancel'){change();$('#stage').textContent='Análisis cancelado.';return}
  if(id==='labSwap'){const a=$('#original').files,b=$('#candidate').files;$('#candidate').files=a;$('#original').files=b;change();return}
  if(id==='labJSON')return save('SELLO-Forense.json',JSON.stringify(job.summary(),null,2),'application/json')
  if(id==='labReport'){
   const report=job.summary()
   const records=[{profile:'Comparación local',lines:report.files.flatMap((f,i)=>[(i?'Copia':'Original')+' · '+f.bytes+' bytes · SHA-256',f.sha256])}]
   for(const r of report.rows)records.push({profile:'Original '+(r.a?.n||'-')+' / copia '+(r.b?.n||'-'),lines:[r.status,
    'Píxeles distintos · '+(r.count??'No comparable'),...(r.bounds?['Extremos en píxeles · '+r.bounds.join(', ')]:[]),
    'Texto diferente · '+(r.textChanged?'Sí':'No observado'),'Cambios numéricos · '+(r.numeric?'Sí':'No observados'),
    ...[r.a,r.b].flatMap((p,i)=>p?.confidence==null?[]:[(i?'Copia':'Original')+' · OCR aproximado '+p.confidence+'/100'])]})
   return reportPDF(pdf.workerURL,records,save,true)
  }
  if(id==='labPNG')return current.map.toBlob(b=>save('SELLO-Mapa-'+(index+1)+'.png',b,'image/png'))
  if(id==='labPage'){index=Number($('#match').value);return inspect()}
  picture(id)
 }
 return {action,clear,change,view,add}
}
