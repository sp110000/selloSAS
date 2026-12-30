// Issuers approved by this person, in this browser. It never adds one by itself.
const store='sello1:trust'
const algs=['Ed25519','ML-DSA-65']
const text=(x,max)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=max&&!/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/.test(x)
const valid=e=>e&&algs.includes(e.alg)&&typeof e.fp==='string'&&/^[\w-]{43}$/.test(e.fp)&&text(e.name,80)&&text(e.via,160)&&typeof e.at==='string'&&!Number.isNaN(Date.parse(e.at))&&typeof e.retired==='boolean'
const damaged='El directorio de emisores está dañado. No se usará ni se sobrescribirá.'
function parse(raw){
 if(raw===null)return []
 let list
 try{list=JSON.parse(raw)}catch{throw Error(damaged)}
 if(!Array.isArray(list)||!list.every(valid)||new Set(list.map(e=>e.alg+e.fp)).size!==list.length)throw Error(damaged)
 return list
}
export const issuers=()=>parse(localStorage.getItem(store))
async function change(edit){
 if(!navigator.locks)throw Error('El navegador no permite coordinar cambios. Usa un navegador compatible.')
 await navigator.locks.request('sello-trust',()=>localStorage.setItem(store,JSON.stringify(edit(issuers()))))
}
export function approve({alg,fp,name,via}){
 const entry={alg,fp:fp.trim(),name:name.trim(),via:via.trim(),at:new Date().toISOString(),retired:false}
 if(!/^[\w-]{43}$/.test(entry.fp))throw Error('Revisa los 43 caracteres de la huella.')
 if(!valid(entry))throw Error('Indica el nombre del emisor y cómo confirmaste su huella, sin caracteres especiales de control.')
 return change(list=>{
  const old=list.find(e=>e.alg===alg&&e.fp===entry.fp)
  if(old&&!old.retired)throw Error('Esa huella ya está aprobada como '+old.name+'.')
  return [entry,...list.filter(e=>e!==old)]
 })
}
export const retire=(alg,fp)=>change(list=>list.map(e=>e.alg===alg&&e.fp===fp?{...e,retired:true}:e))
// Applied to a verification result. A signature or content failure is never improved.
export function judge(r,list,pin){
 const e=r.valid&&list.find(e=>e.alg===r.alg&&e.fp===r.fp)
 if(!e)return r
 r.emisor=e.name
 r.directorio=e.retired?'retirado':'aprobado'
 if(e.retired){
  r.known=false
  if(r.bytesMatch){r.status='Coincide · emisor retirado de tu directorio';r.level='bad'}
 }else if(!pin&&r.bytesMatch){r.known=true;r.status='Coincide · emisor aprobado';r.level='ok'}
 return r
}
// Portable directory. Its signature is checked by the caller before importing.
export const issuersName='SELLO-emisores.json'
const format='sello.issuers.v1'
const wire=list=>JSON.stringify({format,issuers:list.map(({alg,fp,name,via,at,retired})=>({alg,fp,name,via,at,retired}))})
export function exportIssuers(){
 const list=issuers()
 if(!list.length)throw Error('No hay emisores para exportar.')
 return wire(list)
}
export async function importIssuers(text,signer){
 let list
 try{
  const data=JSON.parse(text)
  if(data.format!==format)throw Error()
  list=parse(JSON.stringify(data.issuers))
  if(!list.length||list.length>5000||wire(list)!==text)throw Error()
 }catch{throw Error('Directorio de emisores incompatible o dañado.')}
 const count={added:0,retired:0,kept:0}
 await change(now=>{
  const next=now.slice()
  for(const e of list){
   const i=next.findIndex(x=>x.alg===e.alg&&x.fp===e.fp)
   if(i<0){
    next.push({...e,via:('Directorio firmado '+signer.slice(0,8)+' · '+e.via).slice(0,160).trim()})
    count[e.retired?'retired':'added']++
   }else if(e.retired&&!next[i].retired){next[i]={...next[i],retired:true};count.retired++}
   // A local retirement always wins, so an older directory cannot undo it.
   else count.kept++
  }
  return next
 })
 return count
}
