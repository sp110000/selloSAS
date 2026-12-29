import {Investigation} from './forensic.js'

export function handwriting(done){
 const modal=document.createElement('dialog')
 modal.id='handwriting'
 modal.innerHTML='<h2>Firma manuscrita</h2><p>Dibuja tu propia firma. El trazo es visual y no acredita identidad.</p><canvas width="1440" height="540" aria-label="Zona de firma"></canvas><div class="modes"><label>Tinta<input type="color" value="#102e52"></label><label>Grosor<input type="range" min="2" max="24" value="6"></label></div><div class="actions"><button>Deshacer</button><button>Rehacer</button><button>Limpiar</button><button>Cancelar</button><button class="btn" disabled>Insertar firma</button></div>'
 document.body.append(modal)
 const c=modal.querySelector('canvas'),ctx=c.getContext('2d'),buttons=modal.querySelectorAll('button')
 const strokes=[],redo=[]
 let active
 function repaint(){
  ctx.clearRect(0,0,c.width,c.height)
  ctx.strokeStyle=modal.querySelector('[type=color]').value
  ctx.lineWidth=+modal.querySelector('[type=range]').value
  ctx.lineCap=ctx.lineJoin='round'
  for(const points of strokes){
   ctx.beginPath();ctx.moveTo(...points[0])
   for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[a,b]=points[i]
    ctx.quadraticCurveTo(x,y,(x+a)/2,(y+b)/2)
   }
   ctx.lineTo(...points.at(-1));ctx.stroke()
  }
  buttons[0].disabled=buttons[2].disabled=!strokes.length
  buttons[1].disabled=!redo.length
  buttons[4].disabled=!strokes.some(s=>s.length>1)
 }
 function point(e){
  const r=c.getBoundingClientRect()
  return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]
 }
 c.onpointerdown=e=>{
  if(active!=null||e.button!==0)return
  c.setPointerCapture(e.pointerId);active=e.pointerId
  strokes.push([point(e)]);redo.length=0
 }
 c.onpointermove=e=>{if(active===e.pointerId){strokes.at(-1).push(point(e));repaint()}}
 c.onlostpointercapture=()=>{active=null;repaint()}
 buttons[0].onclick=()=>{redo.push(strokes.pop());repaint()}
 buttons[1].onclick=()=>{strokes.push(redo.pop());repaint()}
 buttons[2].onclick=()=>{redo.push(...strokes.splice(0).reverse());repaint()}
 buttons[3].onclick=()=>modal.close()
 buttons[4].onclick=()=>{const data=c.toDataURL();modal.close();done(data)}
 modal.oninput=repaint
 modal.onclose=()=>{c.width=0;modal.remove()}
 repaint();modal.showModal()
}
export async function preview(container,file,pages,mm,stamp,set){
 const reader=new Investigation()
 container.textContent='Leyendo PDF en este equipo…'
 try{
  const doc=await reader.open(file)
  if(doc.info.type!=='PDF'||doc.info.signatures)throw Error('Usa un PDF sin firmas previas.')
  const number=pages===1?doc.info.pages:1
  const {c,size:[width,height],rotation}=await doc.read(number-1)
  if(!container.isConnected)return
  const side=mm*72/25.4,w=width-side,h=height-side
  if(rotation||Math.min(w,h)<36)throw Error('Página girada o demasiado pequeña.')
  container.innerHTML='<p>Arrastra el sello o usa las flechas. Página '+number+' de '+doc.info.pages+(pages===2?' · La posición se repetirá proporcionalmente. Revisa las demás páginas.':'')+'</p><div class="proof"></div><output></output>'
  const area=container.querySelector('.proof'),out=container.querySelector('output')
  area.append(c,stamp)
  stamp.tabIndex=0;stamp.setAttribute('aria-label','Mover sello')
  stamp.style.width=side/width*100+'%'
  let x=w-18,y=h-18,start
  function move(a,b){
   x=Math.min(w,Math.max(0,a));y=Math.min(h,Math.max(0,b))
   stamp.style.left=x/width*100+'%';stamp.style.top=y/height*100+'%'
   out.textContent='Desde la izquierda '+(x*25.4/72).toFixed(1)+' mm · Desde arriba '+(y*25.4/72).toFixed(1)+' mm'
   set({x:x/w,y:y/h,width,height})
  }
  stamp.onpointerdown=e=>{stamp.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,x,y]}
  stamp.onpointermove=e=>{
   if(!start||!stamp.hasPointerCapture(e.pointerId))return
   move(start[2]+(e.clientX-start[0])*width/area.clientWidth,start[3]+(e.clientY-start[1])*height/area.clientHeight)
  }
  stamp.onkeydown=e=>{
   const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
   if(d){e.preventDefault();move(x+d[0],y+d[1])}
  }
  move(x,y)
 }catch(e){container.textContent='Vista previa no disponible. Comprueba el PDF.';throw e}
 finally{reader.close()}
}

import {Vault,explain} from './custody-store.js'
export function projectVault(raw,load){
 const dlg=document.createElement('dialog')
 dlg.id='projectVault'
 dlg.innerHTML='<h2>Custodia · '+(raw?'Guardar diseño cifrado':'Recuperar diseño')+'</h2><p>Usa tu bóveda local. Si aún no tienes una, créala en Custodia.</p><label>Frase de acceso<input type="password" autocomplete="off"></label><label>Control actual opcional<input type="text" autocomplete="off"></label><p role="status"></p><div class="actions"><button>Cancelar</button><button class="btn">Abrir bóveda</button></div>'
 document.body.append(dlg)
 const [cancel,ok]=dlg.querySelectorAll('button'),[pass,tip]=dlg.querySelectorAll('input'),status=dlg.querySelector('[role=status]')
 let v,timer,select,writing=false
 cancel.onclick=()=>dlg.close()
 dlg.oncancel=e=>{if(writing)e.preventDefault()}
 dlg.onclose=()=>{clearTimeout(timer);pass.value='';v=null;dlg.remove()}
 ok.onclick=async()=>{
  ok.disabled=true
  try{
   if(!v){
    const phrase=pass.value;pass.value=''
    const session=await Vault.open(phrase,tip.value.trim())
    if(!dlg.open)return
    v=session;timer=setTimeout(()=>{if(!writing)dlg.close()},120000)
    pass.parentNode.remove();tip.parentNode.remove()
    const label=document.createElement('label');label.textContent=raw?'Destino del proyecto':'Versión para abrir'
    select=document.createElement('select');label.append(select);status.before(label)
    if(raw)select.add(new Option('Nuevo proyecto',''))
    for(const e of v.files.reverse())if(e.name.endsWith('.sello'))select.add(new Option(e.name+' · v'+e.version+' · '+e.at,e.id))
    ok.textContent=raw?'Guardar cifrado':'Abrir versión'
    status.textContent=raw?'Elige una versión para añadir otra al mismo proyecto.':select.length?'La lectura queda en el registro de Custodia.':'Sin diseños archivados.'
    if(!select.length)ok.hidden=true
    return
   }
   writing=true;cancel.disabled=true
   const f=v.files.find(e=>e.id===select.value)
   if(raw){
    const name=JSON.parse(raw).name.replace(/[^\p{L}\p{N} ._-]/gu,'_').slice(0,90)||'Diseño'
    await v.add(new File([raw],name+'.sello'),f?.doc||'','','Estudio')
    status.textContent='Versión cifrada guardada. Actualiza tu respaldo. Control actual '+v.tip
    ok.hidden=true;cancel.textContent='Cerrar';select.disabled=true;v=null
   }else{
    if(!f||f.size>5000000)throw Error()
    const data=await v.extract(f)
    load(await data.text())
    dlg.close()
   }
  }catch(e){status.textContent=explain(e)}
  finally{ok.disabled=cancel.disabled=writing=false}
 }
 dlg.showModal()
}
