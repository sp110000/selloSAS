import {VERSION} from './version.js'
import {sha256} from '@noble/hashes/sha2.js'
import {diffWordsWithSpace} from 'diff'
const hex=b=>Array.from(b,c=>c.toString(16).padStart(2,'0')).join('')
const digest=b=>hex(sha256(b))
const numbers=s=>s.match(/[+-]?\d+(?:[.,]\d+)*%?/g)||[]
function spawn(id,type='classic'){
 const raw=Uint8Array.from(atob(document.getElementById(id).textContent),x=>x.charCodeAt(0))
 const url=URL.createObjectURL(new Blob([raw],{type:'text/javascript'}))
 try{return new Worker(url,{type})}finally{URL.revokeObjectURL(url)}
}
function canvas(w,h){
 if(!Number.isFinite(w*h)||w*h>4300000||Math.max(w,h)>8192||Math.min(w,h)<1)throw Error('Dimensiones fuera del rango visual.')
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c
}
function scale(w,h){
 return Math.min(1,Math.sqrt(4000000/(w*h)),8192/Math.max(w,h))
}
const get=c=>c.getContext('2d',{willReadFrequently:true})
function bitmap(c){return get(c).getImageData(0,0,c.width,c.height)}
function align(a,b){
 const remaining=new Map()
 for(const x of b){
  if(!remaining.has(x.id))remaining.set(x.id,[])
  remaining.get(x.id).push(x.n)
 }
 const mapped=new Map(),taken=new Set()
 for(const x of a)if(b[x.n]?.id===x.id){mapped.set(x.n,x.n);taken.add(x.n)}
 for(const x of a)if(!mapped.has(x.n)){
  const q=remaining.get(x.id)
  while(q?.length&&taken.has(q.at(-1)))q.pop()
  if(q?.length){const i=q.pop();mapped.set(x.n,i);taken.add(i)}
 }
 const other=b.filter(x=>!taken.has(x.n))
 let k=0
 const rows=a.map(x=>{
  const y=mapped.has(x.n)?b[mapped.get(x.n)]:other[k++]
  const status=!y?'Eliminada':x.id!==y.id?'Modificada o sustituida':x.n!==y.n?'Otra posición':'Sin cambios observados'
  return {a:x,b:y,status}
 })
 for(const y of other.slice(k))rows.push({b:y,status:'Añadida'})
 return rows
}
export function comparePixels(a,b){
 const w=Math.max(a.width,b.width),h=Math.max(a.height,b.height)
 const map=canvas(w,h),ctx=get(map),img=ctx.createImageData(w,h),p=img.data
 let count=0,minX=w,minY=h,maxX=-1,maxY=-1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x<a.width&&y<a.height,v=x<b.width&&y<b.height
  if(!u&&!v)continue
  const i=(y*a.width+x)*4,j=(y*b.width+x)*4,m=(y*w+x)*4
  if(u!==v||a.data[i]!==b.data[j]||a.data[i+1]!==b.data[j+1]||a.data[i+2]!==b.data[j+2]||a.data[i+3]!==b.data[j+3]){
   count++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)
   p[m]=219;p[m+1]=26;p[m+2]=65
  }else{
   const gray=180+Math.floor((b.data[j]+b.data[j+1]+b.data[j+2])/11)
   p[m]=p[m+1]=p[m+2]=gray
  }
  p[m+3]=255
 }
 ctx.putImageData(img,0,0)
 if(count){
  ctx.strokeStyle='#bc0a35';ctx.lineWidth=2
  ctx.strokeRect(minX-4,minY-4,maxX-minX+9,maxY-minY+9)
 }
 return {map,count,bounds:count?[minX,minY,maxX,maxY]:null}
}
export class Investigation {
 constructor(files,ocr,progress){
  this.files=files;this.withOCR=ocr;this.progress=progress;this.workers=[];this.docs=[]
 }
 close(){
  this.closed=true;this.pending?.()
  for(const d of this.docs)d.destroy().catch(()=>{})
  for(const w of this.workers)w.terminate()
 }
 check(){if(this.closed)throw Error('Análisis cancelado.')}
 async recognize(c){
  this.check()
  const init=!this.ocr
  if(init){this.ocr=spawn('ocr');this.workers.push(this.ocr)}
  const pixels=bitmap(c).data
  return new Promise((resolve,reject)=>{
   const fail=()=>reject(Error('No se pudo completar el OCR local. Prueba sin OCR.'))
   this.pending=fail
   this.ocr.onerror=fail
   this.ocr.onmessage=({data})=>{this.pending=null;data.error?fail():resolve(data)}
   this.ocr.postMessage({w:c.width,h:c.height,pixels,...(init?{core:document.querySelector('#core').textContent,lang:document.querySelector('#lang').textContent}:{})},[pixels.buffer])
  })
 }
 async open(file){
  const hash=sha256.create()
  for(let i=0;i<file.size;i+=1048576){
   this.check();hash.update(new Uint8Array(await file.slice(i,i+1048576).arrayBuffer()))
  }
  const info={bytes:file.size,sha256:hex(hash.digest())}
  const ext=file.name.split('.').pop().toLowerCase()
  if(ext==='pdf'){
   const {PDFWorker,getDocument}=await import('pdfjs-dist/build/pdf.mjs')
   this.check()
   const port=spawn('pdfReader');this.workers.push(port)
   const worker=PDFWorker.create({port})
   const data=new Uint8Array(await file.arrayBuffer())
   this.check()
   const task=getDocument({data,worker,useWorkerFetch:false,useWasm:false,
    stopAtErrors:true,isEvalSupported:false,disableAutoFetch:true,maxImageSize:32000000,enableXfa:false})
   this.docs.push(task)
   const pdf=await Promise.race([task.promise,new Promise((_,reject)=>{port.onerror=()=>reject(Error('No se pudo iniciar el lector de PDF.'))})])
   const meta=(await pdf.getMetadata()).info
   Object.assign(info,{type:'PDF',pages:pdf.numPages,version:meta.PDFFormatVersion,author:meta.Author,title:meta.Title,
    producer:meta.Producer,modified:meta.ModDate,forms:meta.IsAcroFormPresent,signatures:meta.IsSignaturesPresent})
   return {info,read:async n=>{
    const page=await pdf.getPage(n+1),base=page.getViewport({scale:2})
    const viewport=page.getViewport({scale:2*scale(base.width,base.height)})
    const c=canvas(Math.ceil(viewport.width),Math.ceil(viewport.height))
    await page.render({canvas:c,viewport,background:'#ffffff'}).promise
    const items=(await page.getTextContent()).items
    const text=items.filter(v=>typeof v.str==='string').map(v=>v.str+(v.hasEOL?'\n':' ')).join('').trim()
    page.cleanup()
    return {c,text,size:[base.width/2,base.height/2],rotation:viewport.rotation}
   }}
  }
  if(['txt','json','xml','csv','md','log'].includes(ext)){
   if(file.size>8388608)throw Error('Para texto superior a 8 MiB usa la comparación SHA-256.')
   const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
   return {info:{...info,type:'Texto UTF-8',pages:1},read:async()=>({text})}
  }
  if(!['jpg','jpeg','png','webp','bmp'].includes(ext))throw Error('Formato no admitido para análisis visual. Usa la comparación SHA-256.')
  const image=await createImageBitmap(file)
  const {width,height}=image,ratio=scale(width,height)
  const c=canvas(Math.max(1,Math.floor(width*ratio)),Math.max(1,Math.floor(height*ratio)))
  get(c).drawImage(image,0,0,c.width,c.height);image.close()
  return {info:{...info,type:ext.toUpperCase(),pages:1,width,height},read:async()=>({c,text:'',size:[width,height]})}
 }
 async scan(index){
  const input=this.sources[index],pages=[]
  for(let n=0;n<input.info.pages;n++){
   this.check();this.progress((index?'Copia':'Original')+' · página '+(n+1)+' de '+input.info.pages)
   const {c,text,size,rotation}=await input.read(n)
   const visual=c?digest(new Uint8Array(bitmap(c).data.buffer)):null
   const id=JSON.stringify([visual,c?.width,c?.height,size,rotation,digest(new TextEncoder().encode(text))])
   let ocr
   if(this.withOCR&&c&&!text.trim())ocr=await this.recognize(c)
   pages.push({n,id,visual,size,rotation,width:c?.width,height:c?.height,text:ocr?.text??text,confidence:ocr?.confidence})
  }
  return pages
 }
 async run(){
  this.sources=[]
  for(const f of this.files){this.check();this.sources.push(await this.open(f))}
  if(this.sources.some(s=>s.info.type==='Texto UTF-8')&&!this.sources.every(s=>s.info.type==='Texto UTF-8'))throw Error('Selecciona dos archivos de texto o dos documentos visuales.')
  const a=await this.scan(0),b=await this.scan(1)
  this.rows=align(a,b)
  for(const row of this.rows){
   this.check()
   const x=row.a?.text||'',y=row.b?.text||''
   row.textChanged=x!==y
   row.numeric=JSON.stringify(numbers(x))!==JSON.stringify(numbers(y))
   if(row.a?.visual&&row.b?.visual){
    if(row.a.visual===row.b.visual&&row.a.width===row.b.width&&row.a.height===row.b.height){row.count=0;continue}
    this.progress('Localizando cambios · página '+(row.a.n+1))
    const view=await this.visual(row)
    row.count=view.count;row.bounds=view.bounds
   }
  }
  return this.rows
 }
 async visual(row){
  const a=row.a&&(await this.sources[0].read(row.a.n)).c
  const b=row.b&&(await this.sources[1].read(row.b.n)).c
  this.check()
  return {a,b,...(a&&b?comparePixels(bitmap(a),bitmap(b)):{})}
 }
 details(row){
  const x=row.a?.text||'',y=row.b?.text||''
  const chunks=x.length+y.length<=150000?diffWordsWithSpace(x,y,{timeout:400,maxEditLength:3000}):null
  return chunks||Object.assign([{removed:true,value:x.slice(0,30000)},{added:true,value:y.slice(0,30000)}],{partial:true})
 }
 summary(){
  const omit=page=>{if(page){const {id,text,...rest}=page;return {...rest,n:page.n+1}}}
  return {version:VERSION,files:this.sources.map(s=>s.info),ocr:this.withOCR,rows:this.rows.map(({a,b,...rest})=>({...rest,a:omit(a),b:omit(b)}))}
 }
}
