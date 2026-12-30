// SELLO Custodia v1. Only encrypted envelopes and ciphertext blobs reach IndexedDB.
import {CompactEncrypt,compactDecrypt,CompactSign,compactVerify,decodeProtectedHeader,base64url,calculateJwkThumbprint} from 'jose'
import {sha256} from '@noble/hashes/sha2.js'

const enc=s=>new TextEncoder().encode(s)
const utf=b=>new TextDecoder('utf-8',{fatal:true}).decode(b)
const json=x=>enc(JSON.stringify(x))
const rnd=n=>crypto.getRandomValues(new Uint8Array(n))
const hash=x=>base64url.encode(sha256(x))
const cfg={alg:'PBES2-HS512+A256KW',enc:'A256GCM',typ:'sello.custody.keys.v1'}
const block=1048576, magic=enc('SELLO-CUSTODIA-1\n')
const maxHeader=32*1024*1024, sigType='sello.custody.audit.v1'
const validDigest=x=>typeof x==='string'&&/^[\w-]{43}$/.test(x)
class Notice extends Error {}
function need(ok,msg='Estructura de custodia inválida.'){if(!ok)throw new Notice(msg)}
export function explain(e){
 if(e instanceof Notice)return e.message
 if(e.name==='QuotaExceededError')return 'El navegador no dispone de espacio suficiente. Conserva una copia externa.'
 return 'No se pudo autenticar la operación. Comprueba la frase, la integridad y los permisos del navegador.'
}
let connection
async function database(){
 if(connection)return connection
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open('sello-custodia-v1',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('records')
  r.onerror=()=>reject(r.error)
  r.onsuccess=()=>{
   connection=r.result
   connection.onversionchange=()=>{connection.close();connection=null}
   resolve(connection)
  }
 })
}
async function read(id){
 const db=await database()
 return new Promise((resolve,reject)=>{
  const r=db.transaction('records').objectStore('records').get(id)
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
 })
}
// Compare the last authenticated envelope within the same write transaction.
async function commit(oldHead,newHead,entries){
 const db=await database()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('records','readwrite',{durability:'strict'})
  const store=tx.objectStore('records'),r=store.get('head')
  let conflict=false
  r.onsuccess=()=>{
   if(r.result!==oldHead){conflict=true;tx.abort();return}
   for(const [id,blob] of entries)store.add(blob,id)
   store.put(newHead,'head')
  }
  tx.oncomplete=()=>resolve()
  tx.onabort=()=>reject(conflict?new Notice('Ya hay una bóveda o cambió en otra pestaña. Bloquea y vuelve a abrir.'):tx.error||new Error())
 })
}
function examine(events){
 need(Array.isArray(events)&&events.length>0)
 const versions=new Map(),ids=new Set()
 let last=null
 for(const [i,e] of events.entries()){
  need(e.seq===i+1&&e.previous===last&&typeof e.at==='string'&&typeof e.custodian==='string')
  need(['alta','ingreso','versión','extracción','revisión','respaldo','restauración','prórroga'].includes(e.action))
  need((i===0)===(e.action==='alta'))
  if(e.action==='ingreso'||e.action==='versión'){
   need(typeof e.doc==='string'&&typeof e.id==='string'&&e.id!=='head'&&!ids.has(e.id))
   need(e.version===(versions.get(e.doc)||0)+1&&(e.version===1)===(e.action==='ingreso'))
   need(Number.isSafeInteger(e.size)&&e.size>=0&&validDigest(e.sha256)&&typeof e.name==='string'&&!/[\\/\0]/.test(e.name))
   need(typeof e.until==='string'&&typeof e.note==='string'&&e.note.length<=500)
   ids.add(e.id);versions.set(e.doc,e.version)
  }
  if(e.action==='extracción'||e.action==='prórroga')need(ids.has(e.target))
  last=hash(json(e))
 }
 return last
}
// An auditor may bring an older checkpoint. The signed log must still contain it.
export async function audit(token,expected,checkpoint,older=false){
 need(typeof token==='string'&&token.length<=maxHeader&&validDigest(expected),'Indica la huella pública completa del custodio por un canal independiente.')
 const header=decodeProtectedHeader(token),pub=header.jwk
 need(header.typ===sigType&&header.alg==='EdDSA'&&pub?.kty==='OKP'&&pub.crv==='Ed25519'&&!pub.d)
 need(await calculateJwkThumbprint(pub)===expected,'La huella del custodio no coincide con la clave del registro.')
 const key=await crypto.subtle.importKey('jwk',pub,'Ed25519',false,['verify'])
 const verified=await compactVerify(token,key,{algorithms:['EdDSA']})
 need(token.split('.').every(s=>base64url.encode(base64url.decode(s))===s))
 const data=JSON.parse(utf(verified.payload))
 need(data.v===1&&typeof data.vault==='string')
 const tip=examine(data.events)
 const known=!checkpoint?0:tip===checkpoint?data.events.length:older?data.events.findIndex(e=>e.previous===checkpoint):-1
 need(!checkpoint||known>0,older?'El control no aparece en este registro. Es una copia anterior a ese control, pertenece a otra bóveda o el historial fue reescrito.':'El último evento no coincide con el control externo. Revisa si es una copia anterior.')
 return {...data,tip,known}
}
async function protectKeys(keys,pass){
 const password=enc(pass),plain=json(keys)
 try{return await new CompactEncrypt(plain).setProtectedHeader(cfg).setKeyManagementParameters({p2c:600000}).encrypt(password)}
 finally{password.fill(0);plain.fill(0)}
}
async function openKeys(token,pass){
 const password=enc(pass)
 try{
  const data=await compactDecrypt(token,password,{keyManagementAlgorithms:[cfg.alg],contentEncryptionAlgorithms:[cfg.enc],maxPBES2Count:600000})
  try{
   need(data.protectedHeader.typ===cfg.typ&&data.protectedHeader.p2c===600000)
   return JSON.parse(utf(data.plaintext))
  }finally{data.plaintext.fill(0)}
 }finally{password.fill(0)}
}
function entries(list){return list.filter(e=>e.action==='ingreso'||e.action==='versión')}
function record(id,position,total){return json(['sello.chunk.v1',id,position,total])}
function storedLength(size){return size+28*Math.max(1,Math.ceil(size/block))}
async function crypt(file,key,id){
 const parts=[],h=sha256.create()
 for(let pos=0;pos<Math.max(1,file.size);pos+=block){
  const data=new Uint8Array(await file.slice(pos,pos+block).arrayBuffer())
  need(data.length===Math.min(block,file.size-pos))
  const iv=rnd(12)
  h.update(data)
  parts.push(iv,await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:record(id,pos,file.size)},key,data))
  data.fill(0)
 }
 return {blob:new Blob(parts),sha256:base64url.encode(h.digest())}
}
async function checkBlob(blob,key,e,collect=false){
 need(blob instanceof Blob&&blob.size===storedLength(e.size),'Falta un bloque o cambió el tamaño del archivo cifrado.')
 const h=sha256.create(),parts=[]
 let offset=0
 for(let pos=0;pos<Math.max(1,e.size);pos+=block){
  const end=offset+28+Math.min(block,e.size-pos)
  const buf=new Uint8Array(await blob.slice(offset,end).arrayBuffer())
  const data=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12),additionalData:record(e.id,pos,e.size)},key,buf.subarray(12)))
  h.update(data)
  if(collect)parts.push(new Blob([data]))
  data.fill(0);offset=end
 }
 need(base64url.encode(h.digest())===e.sha256,'La huella del contenido no coincide.')
 if(collect)return new Blob(parts)
}
export class Vault {
 static async create(pass,custodian){
  need(pass.length>=16&&pass.trim().length>=16,'Usa una frase única de al menos 16 caracteres.')
  need(custodian.trim().length>0&&custodian.length<=100,'Indica un responsable.')
  const key=await crypto.subtle.generateKey('Ed25519',true,['sign','verify'])
  const keys={vault:crypto.randomUUID(),data:base64url.encode(rnd(32)),sign:await crypto.subtle.exportKey('jwk',key.privateKey)}
  const v=await Vault.session(keys,await protectKeys(keys,pass))
  await v.append('alta',{custodian:custodian.trim()})
  return v
 }
 static async session(keys,wrapped){
  const v=new Vault()
  v.id=keys.vault;v.wrapped=wrapped;v.events=[]
  v.pub={kty:'OKP',crv:'Ed25519',x:keys.sign.x}
  v.fingerprint=await calculateJwkThumbprint(v.pub)
  v.sign=await crypto.subtle.importKey('jwk',keys.sign,'Ed25519',false,['sign'])
  const raw=base64url.decode(keys.data)
  try{v.key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])}
  finally{raw.fill(0)}
  return v
 }
 static async unlock(head,pass,control){
  need(typeof head==='string'&&head.length<=maxHeader,'No se encontró una bóveda local compatible. Crea una o restaura una copia.')
  const {wrapped,iv,cipher}=JSON.parse(head)
  const v=await Vault.session(await openKeys(wrapped,pass),wrapped)
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:base64url.decode(iv),additionalData:enc(wrapped)},v.key,base64url.decode(cipher))
  v.token=utf(raw)
  const state=await audit(v.token,v.fingerprint,control)
  need(state.vault===v.id)
  v.events=state.events;v.tip=state.tip;v.head=head
  return v
 }
 static async open(pass,control){return Vault.unlock(await read('head'),pass,control)}
 static async restore(file,pass,control){
  need(file&&validDigest(control),'Selecciona el respaldo y el control externo de 43 caracteres.')
  need(await read('head')===undefined,'Restaura en un perfil vacío. No se reemplazan bóvedas.')
  const prefix=new Uint8Array(await file.slice(0,magic.length+4).arrayBuffer())
  need(magic.every((v,i)=>prefix[i]===v))
  const length=new DataView(prefix.buffer).getUint32(magic.length)
  need(length>0&&length<=maxHeader)
  let offset=prefix.length+length
  const v=await Vault.unlock(utf(await file.slice(prefix.length,offset).arrayBuffer()),pass,control)
  const blocks=[]
  for(const e of v.files){
   const end=offset+storedLength(e.size)
   need(end<=file.size)
   const blob=file.slice(offset,end)
   const parts=[]
   for(let i=0;i<blob.size;i+=block)parts.push(new Blob([await blob.slice(i,i+block).arrayBuffer()]))
   const stored=new Blob(parts)
   await checkBlob(stored,v.key,e)
   blocks.push([e.id,stored]);offset=end
  }
  need(offset===file.size,'El respaldo tiene contenido adicional.')
  v.head=undefined
  await v.append('restauración',{},blocks)
  return v
 }
 get files(){return entries(this.events)}
 until(e){return this.events.findLast(x=>x.action==='prórroga'&&x.target===e.id)?.until??e.until}
 append(action,fields={},records=[]){return this.commitAll([[action,fields]],records)}
 // Several chained events share one signature and one transaction. All or none.
 async commitAll(list,records=[]){
  const events=this.events.slice(),at=new Date().toISOString()
  let previous=this.tip??null
  for(const [action,fields] of list){
   const event={seq:events.length+1,at,custodian:events[0]?.custodian,previous,action,...fields}
   events.push(event);previous=hash(json(event))
  }
  const tip=examine(events)
  const token=await new CompactSign(json({v:1,vault:this.id,events})).setProtectedHeader({alg:'EdDSA',typ:sigType,jwk:this.pub}).sign(this.sign)
  const iv=rnd(12),wrapped=this.wrapped
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc(wrapped)},this.key,enc(token))
  const head=JSON.stringify({wrapped,iv:base64url.encode(iv),cipher:base64url.encode(new Uint8Array(encrypted))})
  need(head.length<=maxHeader,'El registro alcanzó el límite de memoria. Conserva el último respaldo.')
  await commit(this.head,head,records)
  Object.assign(this,{tip,token,head,events})
 }
 async addMany(files,until,note,notify=()=>{}){
  need(files.length>0&&files.length<=1000,'Selecciona entre 1 y 1.000 archivos.')
  need(files.reduce((n,f)=>n+f.size,0)<=256*1024*1024,'Divide el ingreso. El límite por operación es de 256 MiB.')
  need(!until||until>=new Date().toISOString().slice(0,10),'La fecha de revisión ya pasó.')
  const events=[],records=[]
  for(const [i,file] of files.entries()){
   if(!notify(i,files.length))return false
   const id=crypto.randomUUID(),{blob,sha256}=await crypt(file,this.key,id)
   const e={id,doc:crypto.randomUUID(),version:1,name:file.name,size:file.size,sha256,until,note}
   await checkBlob(blob,this.key,e)
   events.push(['ingreso',e]);records.push([id,blob])
  }
  if(!notify(files.length,files.length))return false
  await this.commitAll(events,records)
  return true
 }
 async add(file,doc,until,note){
  need(file,'Selecciona un archivo.')
  const versions=this.files.filter(x=>x.doc===doc)
  need(!doc||versions.length>0)
  need(!until||until>=new Date().toISOString().slice(0,10),'La fecha de revisión ya pasó.')
  const id=crypto.randomUUID(),{blob,sha256}=await crypt(file,this.key,id)
  const e={id,doc:doc||crypto.randomUUID(),version:versions.length+1,name:file.name,size:file.size,sha256,until,note}
  await checkBlob(blob,this.key,e)
  await this.append(doc?'versión':'ingreso',e,[[id,blob]])
 }
 async extend(e,until){
  need(until&&this.until(e)&&until>this.until(e)&&until>=new Date().toISOString().slice(0,10),'Solo se puede ampliar un plazo definido. Sin fecha significa conservación indefinida.')
  await this.append('prórroga',{target:e.id,until})
 }
 async extract(e){
  const blob=await checkBlob(await read(e.id),this.key,e,true)
  await this.append('extracción',{target:e.id})
  return blob
 }
 async verify(backup){
  const payload=[]
  for(const e of this.files){
   const blob=await read(e.id)
   await checkBlob(blob,this.key,e)
   if(backup)payload.push(blob)
  }
  await this.append(backup?'respaldo':'revisión')
  if(backup){
   const header=enc(this.head),prefix=new DataView(new ArrayBuffer(4))
   prefix.setUint32(0,header.length)
   return new Blob([magic,prefix.buffer,header,...payload])
  }
 }
}

// Separate draft namespace. No signing key is retained by the editor.
export async function draftStore(pass){
 const {id,key}=await Vault.open(pass)
 const prefix='draft:1:'+id+':',db=await database()
 const scope=IDBKeyRange.bound(prefix,prefix+'~')
 async function list(){
  return new Promise((resolve,reject)=>{
   const r=db.transaction('records').objectStore('records').getAllKeys(scope)
   r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
  })
 }
 async function open(name){
  need(typeof name==='string'&&name.startsWith(prefix))
  const old=await read(name)
  need(old?.iv?.length===12&&old.data?.byteLength<=22000000)
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:old.iv,additionalData:json([name,old.rev,old.time])},key,old.data)
  return {raw:utf(plain),rev:old.rev,time:old.time,name}
 }
 async function write(name,prev,raw){
  need(typeof name==='string'&&name.startsWith(prefix))
  const rev=crypto.randomUUID(),time=Date.now(),iv=rnd(12)
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:json([name,rev,time])},key,enc(raw))
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('records','readwrite',{durability:'strict'}),s=tx.objectStore('records'),r=s.get(name)
   let conflict=false
   r.onsuccess=()=>{
    if((prev===undefined?r.result!==undefined:r.result?.rev!==prev)){conflict=true;tx.abort();return}
    s.put({rev,time,iv,data},name)
   }
   tx.oncomplete=resolve
   tx.onabort=()=>reject(conflict?new Notice('Otra pestaña cambió este borrador. Guarda tu edición como un borrador nuevo.'):tx.error||new Error())
  })
  return rev
 }
 return {list,open,write,newName:()=>prefix+crypto.randomUUID()}
}

// One active checkpoint per vault. Replace one encrypted document and the
// authenticated index in a single revision-checked transaction.
export async function batchStore(pass){
 const {key,id}=await Vault.open(pass)
 const db=await database(),prefix='batch:1:'+id+':',head=prefix+'index'
 let revision,items=[]
 async function prepare(file,record){
  const id=prefix+crypto.randomUUID()
  const {blob,sha256}=await crypt(file,key,id)
  return [{id,size:file.size,name:file.name,sha256,record},blob]
 }
 async function write(next,blocks){
  const rev=crypto.randomUUID(),iv=rnd(12)
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:json([head,rev])},key,json(next))
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('records','readwrite',{durability:'strict'})
   const s=tx.objectStore('records'),r=s.get(head)
   let conflict=false
   r.onsuccess=()=>{
    if(revision===undefined?r.result!==undefined:r.result?.rev!==revision){
     conflict=true;tx.abort();return
    }
    const keep=new Set(next.map(e=>e.id))
    for(const e of items)if(!keep.has(e.id))s.delete(e.id)
    for(const [e,blob] of blocks)s.add(blob,e.id)
    if(next.length)s.put({rev,iv,cipher},head)
    else s.delete(head)
   }
   tx.oncomplete=resolve
   tx.onabort=()=>reject(conflict?new Notice('Ya hay un lote o cambió en otra pestaña. Recupera el avance antes de continuar.'):tx.error||new Error())
  })
  items=next;revision=rev
 }
 async function create(files){
  need(!await read(head),'Ya existe un avance. Recupéralo o elimínalo antes de guardar otro.')
  const blocks=[]
  for(const f of files)blocks.push(await prepare(f,null))
  await write(blocks.map(b=>b[0]),blocks)
 }
 async function open(){
  const state=await read(head)
  need(state,'No hay un lote guardado en esta bóveda.')
  need(state.cipher?.byteLength<=16*1024*1024)
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:state.iv,additionalData:json([head,state.rev])},key,state.cipher)
  const next=JSON.parse(utf(plain))
  need(Array.isArray(next)&&next.length>0&&next.length<=1536)
  let total=0,pending=false
  const restored=[]
  for(const e of next){
   need(e.id.startsWith(prefix)&&e.id!==head&&Number.isSafeInteger(e.size)&&e.size>=0&&(total+=e.size)<=192*1024*1024)
   if(!e.record)pending=true
   else need(!pending)
   const blob=await checkBlob(await read(e.id),key,e,true)
   restored.push({file:new File([blob],e.name,{type:'application/pdf'}),record:e.record})
  }
  items=next;revision=state.rev
  return restored
 }
 async function advance(index,file,record){
  need(items[index]&&!items[index].record)
  const entry=await prepare(file,record)
  const next=items.slice();next[index]=entry[0]
  await write(next,[entry])
 }
 return {open,create,advance,remove:()=>write([],[])}
}
