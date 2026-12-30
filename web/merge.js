import {batchPDF} from './pades-batch.js'
import {zipSync,strToU8} from 'fflate'
const fail=m=>{throw Error(m)}
const field=/\{\{([\p{L}\d_ .-]+)\}\}/gu
const norm=x=>x.trim().normalize('NFC').toLowerCase()
const dynamic=l=>!l.hidden&&['Superior','Inferior','Texto','QR'].includes(l.kind)
export function fields(p){
 const keys=new Set()
 for(const l of p.layers.filter(dynamic)){
  const rest=l.text.replace(field,(_,k)=>{if(!norm(k))fail('Campo vacío.');keys.add(norm(k));return ''})
  if(rest.includes('{{')||rest.includes('}}'))fail('Revisa los campos. Usa {{nombre}}.')
 }
 return [...keys]
}
export function csv(input){
 const text=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
 let delim=',',quoted=false
 for(const c of text){
  if(c==='"')quoted=!quoted
  if(!quoted&&[',',';','\t','\n'].includes(c)){if(c!=='\n')delim=c;break}
 }
 const rows=[]
 let row=[],value='',closed=false,cells=0
 quoted=false
 for(let i=0;i<=text.length;i++){
  const c=text[i]??'\n'
  if(quoted){
   if(c!=='"')value+=c
   else if(text[i+1]==='"'){value+='"';i++}
   else{closed=true;quoted=false}
  }else if(c===delim||c==='\n'){
   if(++cells>500000)fail('Divide el CSV en archivos de hasta 500 000 celdas.')
   const blank=!row.length&&!value&&!closed
   row.push(value);value='';closed=false
   if(c==='\n'){if(!blank)rows.push(row);row=[]}
  }else if(closed||c==='"'&&value)fail('Comillas incorrectas en el registro '+(rows.length+1))
  else if(c==='"')quoted=true
  else value+=c
 }
 if(quoted)fail('Hay comillas sin cerrar.')
 const headers=rows.shift()?.map(norm)||[]
 if(!headers.length||headers.includes('')||new Set(headers).size!==headers.length)fail('Usa encabezados únicos y completos.')
 if(!rows.length)fail('El CSV no contiene datos.')
 rows.forEach((r,i)=>{if(r.length!==headers.length)fail('Cantidad de columnas incorrecta en el registro '+(i+1))})
 return {headers,rows}
}
export async function stamp(url,canvas,options){
 const blob=await new Promise(r=>canvas.toBlob(r))
 if(!blob)fail('No se pudo renderizar el sello.')
 const png=new Uint8Array(await blob.arrayBuffer()),w=new Worker(url)
 let timer
 try{
  return await new Promise((ok,bad)=>{
   timer=setTimeout(()=>bad(Error('Tiempo de espera agotado.')),60000)
   w.onmessage=({data})=>data.error?bad(Error(data.error)):ok(data.out)
   w.onerror=()=>bad(Error('Error al preparar el PDF.'))
   w.postMessage({mode:'stamp',png,...options},[png.buffer])
  })
 }finally{clearTimeout(timer);w.terminate()}
}
export function merge({project,options,url,bitmap,save,send}){
 const keys=fields(project)
 if(!keys.length)fail('Escribe {{nombre}} u otro campo en una capa de texto o QR.')
 if(!options.file)fail('Selecciona primero el PDF base.')
 const dlg=document.createElement('dialog')
 dlg.id='merge'
 dlg.innerHTML='<h2>Campos y documentos</h2><p>Una copia del PDF por registro. Usa CSV UTF-8 con coma, punto y coma o tabulador. Los datos solo se incorporan al sello.</p><button id="sample">Descargar encabezados</button><label>Archivo CSV<input type="file" id="csv" accept=".csv,.tsv,text/csv"></label><div id="bindings" class="modes"></div><div class="modes"><label>Desde<input type="number" id="from" min="1" value="1"></label><label>Hasta<input type="number" id="to" min="1" value="1"></label><label>Vista previa del registro<input type="number" id="which" min="1" value="1"></label></div><div id="proofSeal"></div><p role="status"></p><p>El ZIP contiene PDF sin firma y un informe JSON. Revisa los campos y el ajuste del texto antes de firmar. El reloj local no acredita la fecha.</p><div class="actions"><button id="showRow">Ver sello</button><button id="make" class="btn">Generar ZIP</button><button id="bpMerge" hidden>Firmar PDF · PAdES</button><button id="protect" hidden>Firmas separadas</button><button id="dismiss">Cerrar</button></div>'
 document.body.append(dlg)
 const $=s=>dlg.querySelector(s),status=$('[role=status]'),maps=$('#bindings')
 let data,busy=false,stop=false,output=[],clock=new Date(),version=0
 const report=m=>{status.textContent=m}
 function reset(){
  output=[];$('#bpMerge').hidden=$('#protect').hidden=true;$('#proofSeal').replaceChildren();report('')
 }
 function controls(){
  maps.replaceChildren()
  for(const k of keys){
   const label=document.createElement('label'),s=document.createElement('select')
   label.textContent=k
   s.add(new Option('Elegir columna',''))
   data.headers.forEach((h,i)=>s.add(new Option(h,String(i))))
   s.add(new Option('Fecha local','date'));s.add(new Option('Hora local','time'))
   const col=data.headers.indexOf(k)
   s.value=col>=0?String(col):k==='fecha'?'date':k==='hora'?'time':''
   label.append(s);maps.append(label)
  }
  $('#from').value=$('#which').value=1;$('#to').value=data.rows.length
  report(data.rows.length+' registros. Comprueba la correspondencia de los campos.')
 }
 function resolved(n){
  if(!data)fail('Selecciona un CSV válido.')
  const row=data.rows[n-1]
  if(!row)fail('Registro fuera del intervalo.')
  const values=new Map()
  keys.forEach((k,i)=>{
   const col=maps.children[i].firstElementChild.value
   if(!col)fail('Asigna el campo '+k+'.')
   const v=col==='date'?clock.toLocaleDateString('es-CO'):col==='time'?clock.toLocaleTimeString('es-CO'):row[Number(col)].trim().replace(/[\n\t]+/g,' ')
   if(!v||/[\x00-\x1f]/.test(v))fail('Registro '+n+' · Falta un valor válido para '+k+'.')
   values.set(k,v)
  })
  return {...project,layers:project.layers.map(l=>{
   if(!dynamic(l))return l
   const text=l.text.replace(field,(_,k)=>values.get(norm(k)))
   if(text.length>300||text.includes('{{')||text.includes('}}'))fail('Registro '+n+' · Texto demasiado largo o con campos sin resolver.')
   return {...l,text}
  })}
 }
 $('#sample').onclick=()=>save('campos.csv','\uFEFF'+keys.join(',')+'\r\n','text/csv')
 $('#csv').onchange=async()=>{
  reset();maps.replaceChildren();data=null
  const token=++version
  try{
   const f=$('#csv').files[0]
   if(!f)return
   if(f.size>8*1024*1024)fail('Divide el CSV en archivos de hasta 8 MiB.')
   const bytes=await f.arrayBuffer()
   if(token!==version)return
   data=csv(new TextDecoder('utf-8',{fatal:true}).decode(bytes));clock=new Date();controls()
  }catch(e){report(e.message)}
 }
 dlg.oninput=()=>{if(!busy)reset()}
 function lock(value){
  busy=value
  for(const node of dlg.querySelectorAll('input,select,button:not(#dismiss)'))node.disabled=value
  $('#dismiss').textContent=value?'Cancelar':'Cerrar'
 }
 async function run(single){
  reset();lock(true);stop=false
  let n
  try{
   const start=Number($(single?'#which':'#from').value),end=single?start:Number($('#to').value)
   if(!data||![start,end].every(Number.isInteger)||start<1||end<start||end>data.rows.length)fail('Selecciona un CSV y un intervalo válido.')
   const count=end-start+1,limit=96*1024*1024
   if(!single&&count*options.file.size>limit)fail('Reduce el intervalo. El lote supera los 96 MiB de trabajo.')
   for(n=start;n<=end;n++)resolved(n)
   const archive=Object.create(null),manifest=[],copies=[]
   let bytes=0
   for(n=start;n<=end;n++){
    report('Registro '+n+' de '+end+'…')
    const c=await bitmap(resolved(n),300)
    if(stop)fail('Cancelado.')
    if(single){$('#proofSeal').append(c);report('Registro '+n+' · Vista previa del sello');return}
    const out=await stamp(url,c,options)
    c.width=0
    if(stop)fail('Cancelado.')
    if((bytes+=out.length)>limit||copies.length>=65534)fail('Reduce el intervalo para respetar la memoria o el formato ZIP.')
    const name='documento-'+String(n).padStart(5,'0')+'.pdf'
    const digest=await crypto.subtle.digest('SHA-256',out)
    archive[name]=out
    copies.push(new File([out],name,{type:'application/pdf'}))
    manifest.push({registro:n,archivo:name,sha256:Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')})
   }
   archive['informe.json']=strToU8(JSON.stringify({firmado:false,documentos:manifest},null,2))
   save('SELLO-'+start+'-'+end+'.zip',zipSync(archive,{level:0}),'application/zip')
   output=copies;$('#bpMerge').hidden=$('#protect').hidden=false;report(count+' documentos generados sin firma.')
  }catch(e){report((stop?'Cancelado':e.message)+' No se exportó ningún documento de este intento.')}
  finally{lock(false)}
 }
 $('#showRow').onclick=()=>run(true)
 $('#make').onclick=()=>run(false)
 $('#bpMerge').onclick=()=>{if(output.length)batchPDF(url,save,output)}
 $('#protect').onclick=()=>{if(output.length){dlg.close();send(output,1)}}
 $('#dismiss').onclick=()=>{if(busy)stop=true;else dlg.close()}
 dlg.oncancel=e=>{if(busy){stop=true;e.preventDefault()}}
 dlg.onclose=()=>dlg.remove()
 dlg.showModal()
}
