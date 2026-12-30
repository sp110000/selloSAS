// Inventario SELLO v1. A canonical JSON document, signed like any other file.
export const inventoryName='SELLO-inventario.json'
const format='sello.inventory.v1'
const key=name=>name.normalize('NFC')
function need(ok,msg='Inventario incompatible o dañado.'){if(!ok)throw Error(msg)}
function check(ref,files){
 need(typeof ref==='string'&&ref.length<=120&&!/[\u0000-\u001f]/.test(ref),'La referencia admite hasta 120 caracteres en una línea.')
 need(Array.isArray(files)&&files.length>0&&files.length<=30000,'El inventario admite entre 1 y 30.000 archivos.')
 const names=new Set()
 for(const f of files){
  need(typeof f?.name==='string'&&f.name.length>0&&f.name.length<=1024&&!/[\\/\u0000-\u001f]/.test(f.name),'Nombre incompatible con el inventario.')
  need(Number.isSafeInteger(f.size)&&f.size>=0&&typeof f.sha256==='string'&&/^[\w-]{43}$/.test(f.sha256))
  const id=key(f.name).toLowerCase()
  need(!names.has(id)&&id!==inventoryName.toLowerCase(),'Hay nombres repetidos o reservados en el inventario.')
  names.add(id)
 }
}
const wire=(ref,files)=>JSON.stringify({format,ref,files:files.map(({name,size,sha256})=>({name,size,sha256}))})
export function buildInventory(ref,files){
 const list=files.slice().sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)
 check(ref,list)
 return wire(ref,list)
}
export function readInventory(text){
 let data
 try{data=JSON.parse(text)}catch{need(false)}
 need(data?.format===format)
 check(data.ref,data.files)
 need(wire(data.ref,data.files)===text)
 return data
}
// received: [{name,size,sha256}], where a missing sha256 means "could not be read".
// Returns one state per received file and the entries nobody accounts for.
export function compareInventory(files,received){
 const expected=new Map(files.map(f=>[key(f.name),f]))
 const states=received.map(r=>{
  const e=expected.get(key(r.name))
  if(!e)return null
  expected.delete(key(r.name))
  return {state:!r.sha256?'indeterminado':r.sha256===e.sha256&&r.size===e.size?'incluido':'distinto'}
 })
 const byHash=new Map()
 for(const e of expected.values())byHash.set(e.sha256,[...(byHash.get(e.sha256)||[]),e])
 for(const [i,r] of received.entries())if(!states[i]){
  const e=r.sha256&&byHash.get(r.sha256)?.pop()
  if(e)expected.delete(key(e.name))
  states[i]=e?{state:'renombrado',alias:e.name}:{state:r.sha256?'ajeno':'indeterminado'}
 }
 return {states,missing:[...expected.values()]}
}
