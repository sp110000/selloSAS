import {drafts} from './drafts.js'
import {handwriting,preview,projectVault} from './studio-tools.js'
import qr from 'qrcode-generator'
import jsQR from 'jsqr'
const cats='Republicano Institucional Neoclásico Jurídico Notarial Académico Médico Científico Corporativo Minimalista Contemporáneo Geométrico Heráldico Diplomático Archivístico Personal'.split(' ')
const names=['Santiago Polo','Medicina','SELLO S.A.S.','historiasclinicas.net Academy','Instituto Horizonte','Norte','Ateneo Aurora','Documento QR']
const palette=['#102e52','#005f59','#923225','#49376e','#8a591d','#232b37']
const kinds=['Pulso','Anillo','Óvalo','Marco','Hexágono','Octágono','Escudo','Roseta','Guilloché','Estrella','Texto','Superior','Inferior','QR','Imagen']
const layer=(kind,text='',size=80,y=50)=>({kind,text,x:50,y,size,angle:0,color:'#102e52',stroke:1,opacity:100,count:12,seed:0,hidden:false,locked:false})
function template(i){
 const name=names[i]||cats[i%16]+' '+(1+Math.floor(i/16))
 const layers=i<0?[]:[layer(['Anillo','Anillo','Marco','Anillo','Octágono','Marco','Anillo','Marco'][i%8],'',94),
 layer(i===6?'Guilloché':i%3===0?'Roseta':i%3===1?'Anillo':'Marco','',87),
 layer('Superior',name.toUpperCase(),name.length>22?5:7),
 layer(i===7?'QR':['Estrella','Escudo','Hexágono','Guilloché','Octágono','Marco','Roseta'][i%7],i===7?'DEMO-004':'',i===7?39:29,46),
 layer('Inferior','DEMOSTRACIÓN',6),layer('Texto',i===7?'':i===1?'MÉDICO':'✦  '+(i<8?'SELLO':cats[i%16].toUpperCase())+'  ✦',4,68)]
 if(i===1)layers.push(layer('Pulso','',23,46))
 for(const l of layers){l.color=palette[i%6];l.count=6+i%21;l.seed=i;l.stroke=l.kind==='Guilloché'?.35:l.kind==='Roseta'?.55:1}
 return {format:'sello/1',name:i<0?'Sin título':name,mm:40,layers}
}
const xml=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
function figure(l,i){
 const {kind:k,size:s,count:n,text:t}=l,r=s/2
 if(k==='Imagen')return '<image href="'+l.text+'" x="'+(-r)+'" y="'+(-r)+'" width="'+s+'" height="'+s+'"/>'
 if(k==='QR'){
  if(!/^[ -~]{1,256}$/.test(t))throw Error('QR requiere entre 1 y 256 caracteres ASCII.')
  const q=qr(0,'M');q.addData(t);q.make()
  let path='',m=q.getModuleCount()
  for(let y=0;y<m;y++)for(let x=0;x<m;x++)if(q.isDark(y,x))path+='M'+x+' '+y+'h1v1h-1z'
  return '<svg x="'+(-r)+'" y="'+(-r)+'" width="'+s+'" height="'+s+'" viewBox="-4 -4 '+(m+8)+' '+(m+8)+'"><rect x="-4" y="-4" width="100%" height="100%" fill="white"/><path stroke="none" fill="black" d="'+path+'"/></svg>'
 }
 if(['Texto','Superior','Inferior'].includes(k)){
  const a=k==='Superior'?1:0,R=a?32:38
  return '<g stroke="none" fill="'+l.color+'" font-family="Georgia,serif" font-size="'+s+'" font-weight="bold" text-anchor="middle">'+(k==='Texto'?'<text y="'+s*.33+'">'+xml(t)+'</text>':'<path id="arc'+i+'" fill="none" d="M-'+R+' 0A'+R+' '+R+' 0 0 '+a+' '+R+' 0"/><text><textPath href="#arc'+i+'" startOffset="50%">'+xml(t)+'</textPath></text>')+'</g>'
 }
 if(k==='Marco')return '<rect x="-'+r+'" y="-'+r+'" width="'+s+'" height="'+s+'" rx="5"/>'
 if(k==='Pulso')return '<path transform="scale('+s/100+')" d="M-50 0H-25L-15 -22L0 27L14 -40L25 0H50"/>'
 if(k==='Escudo')return '<path transform="scale('+s/100+')" d="M0 -50Q25 -37 48 -40Q50 30 0 50Q-50 30 -48 -40Q-25 -37 0 -50Z"/>'
 if(k==='Anillo'||k==='Óvalo')return '<ellipse rx="'+r+'" ry="'+(k==='Óvalo'?r*.68:r)+'"/>'
 const steps=({Hexágono:6,Octágono:8,Estrella:10})[k]||480
 let d=''
 for(let j=0;j<steps;j++){
  const a=j*2*Math.PI/steps,b=a*(k==='Guilloché'?3:1),rad=r*(steps===480?.87+.13*Math.cos(n*a+l.seed):steps===10&&j%2?.48:1)
  d+=(j?'L':'M')+(rad*Math.sin(b)).toFixed(3)+' '+(-rad*Math.cos(b)).toFixed(3)
 }
 return '<path d="'+d+'Z"/>'
}
function svg(p,prefix='s'){
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+p.mm+'mm" height="'+p.mm+'mm" viewBox="0 0 100 100">'+p.layers.map((l,i)=>l.hidden?'':'<g data-layer="'+i+'" transform="translate('+l.x+' '+l.y+') rotate('+l.angle+')" opacity="'+l.opacity/100+'" stroke="'+l.color+'" fill="none" stroke-width="'+l.stroke+'">'+figure(l,prefix+i)+'</g>').join('')+'</svg>'
}
function parse(raw){
 if(raw.length>5000000)throw Error('Proyecto demasiado grande.')
 const p=JSON.parse(raw)
 if(p.format!=='sello/1'||typeof p.name!=='string'||!(Number.isFinite(p.mm)&&p.mm>=5&&p.mm<=200)||!Array.isArray(p.layers)||p.layers.length>200)throw Error('Proyecto incompatible.')
 for(const l of p.layers){
  if(!kinds.includes(l.kind)||typeof l.text!=='string'||typeof l.color!=='string'||!/^#[a-f0-9]{6}$/i.test(l.color)||['x','y','angle','size','opacity','stroke','count','seed'].some(k=>!Number.isFinite(l[k])||Math.abs(l[k])>10000)||l.size<=0||l.count>80||l.count<1||typeof l.hidden!=='boolean'||typeof l.locked!=='boolean'||(l.kind==='Imagen'?!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(l.text):l.text.length>300))throw Error('Capa incompatible.')
  for(const key of Object.keys(l))if(!Object.hasOwn(layer(''),key))throw Error('Propiedad desconocida.')
 }
 svg(p)
 return {format:p.format,name:p.name,mm:p.mm,layers:p.layers}
}
async function bitmap(p,dpi){
 const n=Math.round(p.mm*dpi/25.4)
 if(n<1||n>6000)throw Error('Reduce la resolución a menos de 6000 píxeles.')
 const img=new Image(),url=URL.createObjectURL(new Blob([svg(p).replace(/width="[^"]+mm" height="[^"]+mm"/,'width="'+n+'" height="'+n+'"')],{type:'image/svg+xml'}))
 try{
  img.src=url;await img.decode()
  const c=document.createElement('canvas');c.width=c.height=n
  const ctx=c.getContext('2d');ctx.drawImage(img,0,0,n,n)
  const codes=p.layers.filter(l=>l.kind==='QR'&&!l.hidden)
  if(codes.length){
   ctx.globalCompositeOperation='destination-over';ctx.fillStyle='white';ctx.fillRect(0,0,n,n)
   if(codes.length!==1||jsQR(ctx.getImageData(0,0,n,n).data,n,n)?.data!==codes[0].text)throw Error('QR ilegible. Amplía el código o elimina superposiciones.')
   ctx.clearRect(0,0,n,n);ctx.globalCompositeOperation='source-over';ctx.drawImage(img,0,0,n,n)
  }
  return c
 }finally{URL.revokeObjectURL(url)}
}
export function studio({$,btn,save,pdf,send}){
 let p=template(0),index=2,undo=[],redo=[],zoom=100,tab='Editar',pro=false,dpi=300,drag,grid=false
 const B=(id,name,main=false)=>btn('st'+id,name,null,main?'btn':'outline')
 const key='sello1:studio:'
 const snap=()=>JSON.stringify(p)
 const draft=drafts(snap,raw=>{p=parse(raw);undo=[];redo=[];index=0;tab='Editar';refresh()})
 let position=null
 const paint=()=>{position=null;if($('#studio'))$('#studio').innerHTML=body()}
 const input=(k,label,value,type='text')=>'<label>'+label+'<input type="'+type+'" data-prop="'+k+'" value="'+xml(value)+'" '+(type==='number'?'step="any"':'maxlength="300"')+'></label>'
 const view=()=>'<div id="studio">'+body()+'</div>'
 function body(){
  const l=p.layers[index]
  const top='<div class="line"><h1>Estudio</h1><div class="actions">'+['Editar','Plantillas','Mis sellos'].map((t,i)=>B('tab'+i,t,t===tab)).join('')+'</div></div>'
  if(tab==='Plantillas')return top+'<p>40 diseños editables · Muestras sin acreditación</p><div class="gallery">'+Array.from({length:40},(_,i)=>'<button data-action="sttpl'+i+'">'+svg(template(i),'t'+i+'x')+'<strong>'+xml(template(i).name)+'</strong></button>').join('')+'</div>'
  if(tab==='Mis sellos')return top+B('resume','Recuperar borrador')+B('recover','Abrir desde Custodia',true)+'<label>Importar proyecto .sello<input type="file" id="stOpen"></label><p>Proyectos locales en claro. Guarda los diseños sensibles en Custodia.</p>'+Object.keys(localStorage).filter(k=>k.startsWith(key)).sort().reverse().map(k=>B('read'+k.slice(key.length).replace(/\D/g,''),xml(parse(localStorage[k]).name)+' · '+new Date(+k.slice(key.length)).toLocaleString())).join('')
  return top+'<div class="actions left">'+B('new','Nuevo')+B('auto',draft.active?'Detener autoguardado':'Activar autoguardado')+B('vault','Guardar cifrado',true)+B('save','Guardar versión local')+B('undo','Deshacer')+B('redo','Rehacer')+B('pro',pro?'Modo simple':'Modo profesional')+B('export','Proyecto .sello')+'</div>'+
  '<p id="draftStatus" role="status">'+xml(draft.notice||'Autoguardado desactivado.')+'</p><div class="desk"><section>'+input('name','Nombre del diseño',p.name)+'<h3>Capas</h3>'+p.layers.map((v,i)=>B('pick'+i,(v.locked?'🔒 ':'')+(v.hidden?'◌ ':'')+v.kind,i===index)).join('')+
  '<label>Añadir elemento<select id="stKind">'+kinds.slice(0,-1).map(k=>'<option>'+k+'</option>').join('')+'</select></label>'+B('add','+ Insertar')+B('ink','Dibujar firma')+'<label>Logo o firma autorizada<input type="file" id="stImage" accept="image/png,image/jpeg,image/webp"></label></section>'+
  '<section><div class="stage '+(grid?'gridOn':'')+'"><div id="artboard">'+svg(p)+'</div></div><div class="actions">'+B('minus','−')+zoom+' %'+B('plus','+')+B('grid','Cuadrícula')+'</div><p>'+p.mm+' mm · '+dpi+' ppp · Sin acreditación · Versión local sin cifrar</p><div class="actions">'+['SVG','PNG','JPG','WEBP'].map(t=>B(t,t)).join('')+'</div></section>'+
  '<section>'+input('mm','Tamaño en mm',p.mm,'number')+'<label>Resolución<select id="stDpi">'+[96,150,300,600,1200].map(n=>'<option '+(dpi===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
  (l?'<h3>'+l.kind+'</h3>'+B('lock',l.locked?'Desbloquear':'Bloquear')+B('hide',l.hidden?'Mostrar':'Ocultar')+(l.locked?'':(['Texto','Superior','Inferior','QR'].includes(l.kind)?input('text','Contenido',l.text):'')+input('color','Tinta',l.color,'color')+Object.entries({size:'Tamaño',...(pro?{x:'X',y:'Y',angle:'Rotación',opacity:'Opacidad',stroke:'Grosor',count:'Repeticiones',seed:'Semilla'}:{})}).map(([k,v])=>input(k,v,l[k],'number')).join('')+B('dup','Duplicar')+B('up','Subir')+B('delete','Eliminar')):'')+'</section></div>'+
  '<div class="box pad"><h2>Aplicar a una copia PDF</h2><p>El dibujo por sí solo no autentica el documento. Revisa la copia antes de firmar. Se rechazan PDF con firmas previas.</p><input type="file" id="stPdf" accept=".pdf"><div class="modes"><label>Páginas<select id="stPage"><option>Primera</option><option>Última</option><option>Todas</option></select></label><label>Posición<select id="stPos"><option>Inferior derecha</option><option>Inferior izquierda</option><option>Centro</option><option>Superior derecha</option><option>Superior izquierda</option><option disabled>Personalizada</option></select></label></div>'+B('preview','Posicionar sobre la página')+'<div id="stProof"></div><div class="actions">'+B('copy','Descargar copia')+B('sign','Continuar a PAdES',true)+B('jws','Ed25519 / ML-DSA-65')+'</div></div>'
 }
 function refresh(){paint();const a=$('#artboard');if(a)a.style.width=zoom+'%'}
 function edit(fn){
  const old=snap()
  try{fn();parse(snap())}catch(e){p=parse(old);refresh();throw e}
  undo.push(old);if(undo.length>30)undo.shift();redo=[];refresh();draft.changed()
 }
 async function action(id){
  const k=id.slice(2),l=p.layers[index],n=Number(k.match(/\d+$/)?.[0])
  if(k==='auto')return draft.active?draft.stop():draft.dialog(false)
  if(k==='resume')return draft.dialog(true)
  if(k==='vault'||k==='recover')return projectVault(k==='vault'?snap():null,raw=>{const next=parse(raw);edit(()=>{draft.separate();p=next;index=0;tab='Editar'})})
  if(k==='ink')return handwriting(data=>{
   try{edit(()=>{p.layers.push(layer('Imagen',data,65));index=p.layers.length-1})}
   catch(e){$('#warning').textContent=e.message}
  })
  if(k==='preview'){
   const file=$('#stPdf').files[0],pages=$('#stPage').selectedIndex
   if(!file)throw Error('Selecciona un PDF.')
   const host=document.createElement('div')
   $('#stProof').replaceChildren(host)
   position=null;$('#stPos').selectedIndex=0
   const stamp=await bitmap(p,300)
   if(host.isConnected)await preview(host,file,pages,p.mm,stamp,v=>{position={...v,file,pages};$('#stPos').selectedIndex=5})
   return
  }
  if(k.startsWith('tab'))tab=['Editar','Plantillas','Mis sellos'][n]
  else if(k.startsWith('pick'))index=n
  else if(k==='save'){if(p.layers.some(v=>v.kind==='Imagen'))throw Error('Exporta el proyecto y guárdalo cifrado en Custodia.');localStorage.setItem(key+Date.now(),snap());tab='Mis sellos'}
  else if(k==='export')return save('Diseño.sello',snap(),'application/json')
  else if(k==='new'||k.startsWith('tpl')||k.startsWith('read'))return edit(()=>{draft.separate();p=k.startsWith('read')?parse(localStorage[key+n]):template(k==='new'?-1:n);index=Math.min(2,p.layers.length-1);tab='Editar'})
  else if(k==='pro')pro=!pro
  else if(k==='grid')grid=!grid
  else if(k==='minus'||k==='plus')zoom=Math.max(50,Math.min(250,zoom+(k==='plus'?25:-25)))
  else if(k==='undo'||k==='redo'){
   const [a,b]=k==='undo'?[undo,redo]:[redo,undo]
   if(a.length){b.push(snap());p=parse(a.pop());index=0;draft.changed()}
  }else if(k==='SVG')return save('Sello.svg',svg(p),'image/svg+xml')
  else if(['PNG','WEBP','JPG'].includes(k)){
   const c=await bitmap(p,dpi),ctx=c.getContext('2d')
   if(k==='JPG'){ctx.globalCompositeOperation='destination-over';ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)}
   const type='image/'+(k==='JPG'?'jpeg':k.toLowerCase()),blob=await new Promise(r=>c.toBlob(r,type,.97))
   if(blob?.type!==type)throw Error('Formato no disponible.')
   save('Sello.'+k.toLowerCase(),blob,type)
  }else if(['copy','sign','jws'].includes(k)){
   const file=$('#stPdf').files[0],where=$('#stPos').selectedIndex,pages=$('#stPage').selectedIndex,mm=p.mm
   if(!file||!p.layers.some(v=>!v.hidden))throw Error('Selecciona un PDF y un diseño visible.')
   const placement=where===5?position:null
   if(where===5&&(placement?.file!==file||placement.pages!==pages))throw Error('Repite la vista previa.')
   const c=await bitmap(p,300),png=new Uint8Array(await (await new Promise(r=>c.toBlob(r))).arrayBuffer())
   const w=new Worker(pdf.workerURL)
   try{
    const out=await new Promise((ok,fail)=>{
     const timer=setTimeout(()=>fail(Error('Tiempo agotado.')),60000)
     w.onmessage=({data})=>{clearTimeout(timer);data.error?fail(Error(data.error)):ok(data.out)}
     w.onerror=()=>fail(Error('Error PDF.'));w.postMessage({mode:'stamp',file,png,mm,where,pages,placement})
    })
    const copy=new File([out],'Sellado-'+file.name,{type:'application/pdf'})
    save(copy.name,copy,'application/pdf')
    if(k!=='copy'&&$('#studio'))send(copy,k==='sign'?7:1)
   }finally{w.terminate()}
  }else return edit(()=>{
   if(k==='add'){const kind=$('#stKind').value;p.layers.push(layer(kind,'Texto',kind==='QR'?36:['Texto','Superior','Inferior'].includes(kind)?6:50));index=p.layers.length-1}
   else if(k==='lock')l.locked=!l.locked
   else if(k==='hide')l.hidden=!l.hidden
   else if(!l.locked){
    if(k==='dup'){p.layers.push({...l});index=p.layers.length-1}
    if(k==='delete'){p.layers.splice(index,1);index=0}
    if(k==='up'&&index<p.layers.length-1){p.layers.splice(index,1);p.layers.splice(++index,0,l)}
   }
  })
  refresh()
 }
 async function change(x){
  const k=x.dataset.prop,f=x.files?.[0]
  if(['stPage','stPos','stPdf'].includes(x.id)){
   position=null;$('#stProof').replaceChildren()
   if($('#stPos').selectedIndex===5)$('#stPos').selectedIndex=0
   return
  }
  if(k)return edit(()=>{const obj=['mm','name'].includes(k)?p:p.layers[index];obj[k]=x.type==='number'?x.valueAsNumber:x.value})
  if(x.id==='stDpi'){dpi=+x.value;refresh()}
  if(!f)return
  if(f.size>5000000)throw Error('Máximo de importación 5 MB.')
  if(x.id==='stOpen'){const next=parse(await f.text());edit(()=>{draft.separate();p=next;index=0;tab='Editar'})}
  if(x.id==='stImage'){
   if(!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('Usa PNG, JPG o WEBP.')
   const img=await createImageBitmap(f),c=document.createElement('canvas'),scale=Math.min(1,1000/Math.max(img.width,img.height))
   c.width=img.width*scale;c.height=img.height*scale;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
   edit(()=>{p.layers.push(layer('Imagen',c.toDataURL(),34));index=p.layers.length-1})
  }
 }
 document.addEventListener('pointerdown',e=>{
  const g=e.target.closest('#artboard [data-layer]')
  if(!g)return
  index=+g.dataset.layer
  const l=p.layers[index]
  if(l.locked)return
  g.setPointerCapture(e.pointerId)
  drag={g,l,x:e.clientX,y:e.clientY,scale:100/$('#artboard').clientWidth}
 })
 document.addEventListener('pointermove',e=>{
  if(!drag)return
  const {g,l,x,y,scale}=drag
  drag.a=l.x+(e.clientX-x)*scale;drag.b=l.y+(e.clientY-y)*scale
  g.setAttribute('transform','translate('+drag.a+' '+drag.b+') rotate('+l.angle+')')
 })
 function end(){if(!drag)return;const {l,a,b}=drag;drag=null;if(a!=null)edit(()=>{l.x=+a.toFixed(2);l.y=+b.toFixed(2)});else refresh()}
 document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)
 return {view,action,change,leave:()=>{if(draft.active)draft.stop('Autoguardado detenido al salir de Estudio.')}}
}
