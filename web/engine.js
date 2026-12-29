import {ed25519} from '@noble/curves/ed25519.js'
import {ml_dsa65} from '@noble/post-quantum/ml-dsa.js'
import {sha256} from '@noble/hashes/sha2.js'
import {CompactEncrypt,compactDecrypt} from 'jose'
const bytes=x=>new TextEncoder().encode(x)
const enc=x=>btoa(String.fromCharCode(...x)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const text=x=>new TextDecoder('utf-8',{fatal:true}).decode(x)
const wire=x=>enc(bytes(JSON.stringify(x)))
function check(ok,msg='Evidencia incompatible o dañada'){if(!ok)throw Error(msg)}
function decode(x){
 check(typeof x==='string'&&/^[\w-]+$/.test(x))
 const b=Uint8Array.from(atob(x.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 check(enc(b)===x)
 return b
}
const provider=alg=>{
 check(['Ed25519','ML-DSA-65'].includes(alg),'Perfil no admitido')
 return alg==='Ed25519'?ed25519:ml_dsa65
}
const jwk=(alg,pk)=>alg==='Ed25519'?{crv:alg,kty:'OKP',x:enc(pk)}:{alg,kty:'AKP',pub:enc(pk)}
const print=j=>enc(sha256(bytes(JSON.stringify(j))))
const typ='sello+jws',cfg={alg:'PBES2-HS512+A256KW',enc:'A256GCM'}
let active
async function unlock(vault,password,alg){
 const pw=bytes(password)
 let seed
 try{
  check(pw.length>=16,'La frase debe tener al menos 16 caracteres.')
  if(vault){
   check(vault.alg===alg && vault.token.length<4096,'Identidad incompatible')
   const result=await compactDecrypt(vault.token,pw,{keyManagementAlgorithms:[cfg.alg],contentEncryptionAlgorithms:[cfg.enc],maxPBES2Count:600000})
   seed=result.plaintext
   check(result.protectedHeader.p2c===600000 && result.protectedHeader.profile===alg && seed.length===32)
  }else seed=crypto.getRandomValues(new Uint8Array(32))
  const pair=provider(alg).keygen(seed)
  const pub=jwk(alg,pair.publicKey),fp=print(pub)
  if(vault){
   check(fp===vault.fp,'Identidad distinta')
   active={alg,fp,pub,key:pair.secretKey}
   if(seed===active.key)seed=undefined
   return {fp}
  }
  const token=await new CompactEncrypt(seed).setProtectedHeader({...cfg,profile:alg}).setKeyManagementParameters({p2c:600000}).encrypt(pw)
  pair.secretKey.fill(0)
  return {alg,fp,token}
 }catch(e){throw Error(vault?'No se pudo abrir la clave. Revisa la frase y la identidad.':'Error al crear la identidad local.')}
 finally{pw.fill(0);seed?.fill(0)}
}
async function digest(file){
 const hash=sha256.create()
 for(let i=0;i<file.size;i+=1048576){
  const block=await file.slice(i,i+1048576).arrayBuffer()
  check(block.byteLength===Math.min(1048576,file.size-i),'El archivo cambió durante la lectura.')
  hash.update(new Uint8Array(block))
  if(i%8388608===0||i+block.byteLength===file.size)postMessage({progress:(i+block.byteLength)/file.size})
 }
 return {v:1,purpose:'sello.document',bytes:String(file.size),sha256:enc(hash.digest())}
}
function inspect(jws,required){
 check(jws.length<=16384)
 const parts=jws.split('.')
 check(parts.length===3)
 const [h,p,s]=parts
 const {alg,jwk:pub}=JSON.parse(text(decode(h)))
 const cryptoAlg=provider(alg)
 check(alg===required,'El perfil de la firma no coincide con el seleccionado.')
 const pk=decode(alg==='Ed25519'?pub.x:pub.pub)
 check(pk.length===(alg==='Ed25519'?32:1952)&&wire({alg,typ,jwk:jwk(alg,pk)})===h)
 const signature=decode(s)
 const valid=signature.length===(alg==='Ed25519'?64:3309)&&cryptoAlg.verify(signature,bytes(h+'.'+p),pk,alg==='Ed25519'?{zip215:false}:undefined)
 const {v,purpose,bytes:len,sha256:sum}=JSON.parse(text(decode(p)))
 check(v===1&&purpose==='sello.document'&&typeof len==='string'&&/^(0|[1-9][0-9]*)$/.test(len)&&BigInt(len)<=18446744073709551615n&&decode(sum).length===32&&wire({v,purpose,bytes:len,sha256:sum})===p)
 return {valid,fp:print(pub),p,alg}
}
async function job({op,file,ev,vault,password,alg,pin,cached}) {
 if(op==='create'||op==='unlock')return unlock(vault,password,alg)
 if(op==='compare')return digest(file)
 if(op==='sign'){
  check(active&&active.alg===alg,'Desbloquea la clave.')
  const m=await digest(file)
  if(typeof cached==='string'){
   try{
    const prior=inspect(cached,alg)
    if(prior.valid&&prior.fp===active.fp&&prior.p===wire(m))
     return {jws:cached,fp:active.fp,alg,hash:m.sha256,status:'Recuperado',level:'ok'}
   }catch{} // Refirmar si la evidencia guardada no sirve.
  }
  const input=wire({alg,typ,jwk:active.pub})+'.'+wire(m)
  const jws=input+'.'+enc(provider(alg).sign(bytes(input),active.key))
  check(inspect(jws,alg).valid,'La firma no superó la comprobación.')
  return {jws,fp:active.fp,alg,hash:m.sha256,status:'Firmado',level:'ok'}
 }
 check(op==='verify'&&ev,'Falta la evidencia .jws')
 check(ev.size<=16384,'Evidencia demasiado grande para v1')
 const {valid,fp,p}=inspect(text(await ev.arrayBuffer()),alg)
 if(!valid)return {fp,alg,status:'Firma inválida',level:'bad',integrity:'Indeterminada',valid}
 const m=await digest(file),same=p===wire(m)
 const known=fp===pin
 return {fp,alg,valid,bytesMatch:same,hash:m.sha256,integrity:same?'Coincide':'Diferente',known,
 status:!same?'Archivo diferente':known?'Coincide con la clave indicada':pin?'Huella distinta de la indicada':'Coincide · clave desconocida',
 level:!same||(pin&&!known)?'bad':known?'ok':'warn'}
}
onmessage=async({data})=>{
 try{postMessage({done:await job(data)})}
 catch(e){postMessage({error:e instanceof SyntaxError||e instanceof TypeError?'Formato de evidencia no válido.':e.message||'No se pudo completar la operación.'})}
}
