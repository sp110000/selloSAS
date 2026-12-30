import {VERSION} from './version.js'
import {batchPDF} from './pades-batch.js'
import {downloadQR} from './qr.js'
import {reportPDF} from './report.js'
// PDF work is isolated in a short-lived worker. No file or password is persisted.
export function pdfUI({$,btn,box,help,esc,title,tag,line,save,dialog}){
 let output,report,filename,worker,timeout,active=false
 const workerURL=URL.createObjectURL(new Blob([PDF_ENGINE],{type:'text/javascript'}))
 function view(){
  return title('Firma PDF','Firma con tu certificado institucional o revisa firmas PAdES sin conexión.')+
  btn('pdfBatch','Firmar varios PDF',12)+'<br>'+
  box('<div class="modes"><label>Operación<select id="pdfMode"><option value="sign">Firmar PDF · PAdES B-B</option><option value="verify">Verificar PDF</option></select></label></div>'+
   '<label class="drop section">Documento PDF<input id="pdfFile" type="file" accept=".pdf,application/pdf"></label>'+
   '<div id="credentials"><label>Certificado con clave privada · PKCS#12<input id="pfx" type="file" accept=".p12,.pfx"></label>'+
   '<label>Contraseña del certificado<input type="password" id="pdfPass" autocomplete="off"></label>'+
   '<label><input type="checkbox" id="visible"> Añadir una hoja visible de constancia al final</label>'+
   help('Sin marcar, la firma es invisible. Para cofirmar selecciona un PDF firmado y deja esta opción sin marcar. El original se conserva.')+'</div>'+
   '<label class="section">Raíz de confianza opcional · X.509<input id="ca" type="file" accept=".cer,.crt,.der,.pem"></label>'+
   help('Obtén la raíz de tu institución por una vía independiente. No uses una raíz enviada con el documento sin confirmarla.')+
   '<div class="actions left">'+btn('pdfRun','Firmar PDF',1,'btn')+btn('pdfClear','Limpiar',null,'link')+'</div>')+
   '<div id="pdfOutput" aria-live="polite"></div>'+help('Procesamiento local. SELLO no conserva el certificado privado ni la contraseña. No consultamos servicios de revocación ni de sellado de tiempo. Usa archivos de prueba durante el piloto.')
 }
 function change(x){
  if(x.id==='pdfMode'){
   const sign=x.value==='sign'
   $('#credentials').hidden=!sign
   if(!sign){$('#pfx').value='';$('#pdfPass').value='';$('#visible').checked=false}
   $('[data-action=pdfRun]').textContent=sign?'Firmar PDF':'Verificar PDF'
  }
  if(x.id==='pdfFile'||x.id==='pdfMode'||x.id==='ca'||x.id==='pfx')clear()
 }
 function clear(){
  output=report=filename=null
  if($('#pdfOutput'))$('#pdfOutput').textContent=''
  if($('#warning'))$('#warning').textContent=''
 }
 function finish(message=''){
  clearTimeout(timeout);worker?.terminate();worker=null;active=false
  dialog.close()
  $('#warning').textContent=message
  if(message)$('#warning').scrollIntoView({block:'nearest'})
 }
 function display({out,...info}){
  output=out;report=info
  const {records,covered,root}=info
  const status=!records.length?'Sin firmas compatibles':!covered?'Cambios posteriores sin cubrir':out?'PDF firmado y comprobado':'Integridad de la última revisión comprobada'
  $('#pdfOutput').innerHTML=box(line('<h2>Resultado</h2>',tag(status,covered?'ok':'warn'))+
   '<div class="actions left">'+(out?btn('pdfSave','Descargar PDF firmado',12,'btn'):'')+btn('pdfPrint','Informe PDF',12)+btn('pdfReport','Informe JSON',12)+(covered?btn('pdfQR','Guardar QR'):'')+'</div>'+
   '<p>SHA-256 del PDF</p><code>'+esc(info.digest)+'</code>'+(info.qr?help('QR de referencia coincidente. La firma se ha comprobado por separado.'):'')+
   (covered?help('El QR identifica esta copia exacta. Compártelo junto al PDF firmado.'):'')+
   (root?'<p>Huella SHA-256 de la raíz indicada</p><code>'+esc(root)+'</code>':'')+
   help('Los nombres proceden de certificados. Una firma válida no acredita por sí sola la identidad legal. Las firmas previas cubren sus respectivas revisiones.'))+
   records.map((r,i)=>box(line('<h3>Firma '+(i+1)+' · '+esc(r.subject)+'</h3>',tag('Firma válida'))+
    '<p>Emisor · '+esc(r.issuer)+'</p><p>'+esc(r.algorithm)+' · SHA-256 · '+r.coverage+' bytes cubiertos hasta el fin de la revisión, salvo la firma</p>'+
    '<p>'+esc(r.trust)+' · '+esc(r.validity)+'</p><p>Revocación desconocida · Sin tiempo acreditado</p>'+
    '<details><summary>Datos del certificado</summary><p>'+esc(r.start)+' — '+esc(r.end)+'</p>SHA-256<code>'+esc(r.fp)+'</code></details>')).join('')
  $('#pdfOutput').scrollIntoView({block:'start'})
 }
 async function action(id,expected){
  if(id==='pdfStop')return finish('Operación cancelada.')
  if(active)return
  if(id==='pdfBatch')return batchPDF(workerURL,save)
  if(id==='pdfQR')return downloadQR('PDF:'+report.digest,save)
  if(id==='pdfPrint'){
   const items=report.records.map((r,i)=>({profile:'PDF · '+r.algorithm,lines:[
    'Firma válida en su revisión · '+r.coverage+' bytes',
    report.covered?(i===report.records.length-1?'Cubre la última revisión':'Existen revisiones posteriores'):'Hay cambios sin cubrir',
    'Titular declarado · '+r.subject,'Emisor · '+r.issuer,r.trust,r.validity,
    'SHA-256 del certificado',r.fp,'SHA-256 del PDF completo',report.digest,
    ...(report.root?['SHA-256 de la raíz indicada',report.root]:[]),
    ...(report.qr?['Referencia QR coincidente']:[])
   ]}))
   if(!items.length)items.push({profile:'PDF',lines:['Sin firmas compatibles','SHA-256 del PDF',report.digest]})
   return reportPDF(workerURL,items,save)
  }
  if(id==='pdfSave')return save(filename,output,'application/pdf')
  if(id==='pdfReport')return save('SELLO-PAdES.json',JSON.stringify({version:VERSION,...report},null,2),'application/json')
  if(id==='pdfClear'){clear();for(const x of document.querySelectorAll('.content input')){x.value='';x.checked=false}return}
  if(id!=='pdfRun')return
  const mode=$('#pdfMode').value,file=$('#pdfFile').files[0],ca=$('#ca').files[0]
  if(!file)throw Error('Selecciona el documento PDF.')
  const pfx=$('#pfx').files[0],password=$('#pdfPass').value,visible=$('#visible').checked
  if(mode==='sign'&&(!pfx||!password))throw Error('Selecciona el archivo .p12 o .pfx e introduce su contraseña.')
  clear()
  filename=file.name.replace(/\.pdf$/i,'')+'.firmado.pdf'
  worker=new Worker(workerURL);active=true
  dialog.className='';dialog.innerHTML='<h2>Comprobando el PDF</h2><progress></progress>'+btn('pdfStop','Cancelar')
  dialog.showModal()
  timeout=setTimeout(()=>finish('Se agotó el tiempo de procesamiento. El original no cambió.'),120000)
  worker.onerror=()=>finish('No se pudo procesar el PDF en este navegador.')
  worker.onmessage=({data})=>{
   if(!data.error&&expected){
    if(data.digest!==expected)return finish('El QR no corresponde a esta copia del PDF. No se confirmó la referencia.')
    data.qr=true
   }
   finish(data.error);if(!data.error)display(data)
  }
  $('#pdfPass').value='';$('#pfx').value=''
  worker.postMessage({mode,file,ca,...(mode==='sign'?{pfx,password,visible}:{})})
 }
 return {view,change,action,clear,workerURL,get active(){return active}}
}
