// Approval rules and decisions. Both are canonical JSON signed as SELLO JWS v1.
export const ruleName='SELLO-regla.json'
const ruleFormat='sello.rule.v1',actFormat='sello.act.v1',fileFormat='sello.act.file.v1',ruleFileFormat='sello.rule.file.v1'
const algs=['Ed25519','ML-DSA-65']
const fail=msg=>{throw Error(msg)}
const text=(x,max)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=max&&!/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/.test(x)
const same=x=>x.normalize('NFC').toLowerCase()
const digest=x=>typeof x==='string'&&/^[\w-]{43}$/.test(x)
const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x
const ruleWire=r=>JSON.stringify({format:ruleFormat,scope:r.scope,revision:r.revision,until:r.until,
 roles:r.roles.map(({name,need})=>({name,need})),members:r.members.map(({name,role,alg,fp})=>({name,role,alg,fp}))})
export function buildRule(r){
 if(!text(r.scope,120))fail('Indica la dependencia o el trámite al que se aplica la regla.')
 if(!Number.isSafeInteger(r.revision)||r.revision<1||r.revision>1000000)fail('La revisión debe ser un número entero desde 1.')
 if(r.until!==''&&!day(r.until))fail('Fecha de vencimiento inválida.')
 if(!Array.isArray(r.members)||!r.members.length||r.members.length>200)fail('Añade entre 1 y 200 responsables.')
 if(!Array.isArray(r.roles)||!r.roles.length||r.roles.length>10)fail('Usa entre 1 y 10 roles.')
 const people=new Set(),keys=new Set(),roles=new Map()
 for(const x of r.roles){
  if(!text(x.name,60)||roles.has(same(x.name)))fail('Rol repetido o inválido.')
  roles.set(same(x.name),{...x,count:0})
 }
 for(const m of r.members){
  if(!text(m.name,80)||!algs.includes(m.alg)||!digest(m.fp))fail('Revisa el nombre, el perfil y los 43 caracteres de la huella.')
  // One person, one key and one role. This is what separates duties.
  if(people.has(same(m.name)))fail(m.name+' ya figura en la regla. Cada persona ocupa un solo rol.')
  if(keys.has(m.fp))fail('Esa huella ya pertenece a otra persona de la regla.')
  const role=[...roles.values()].find(x=>x.name===m.role)||fail('Hay responsables sin un rol definido.')
  people.add(same(m.name));keys.add(m.fp);role.count++
 }
 for(const x of roles.values())if(!Number.isSafeInteger(x.need)||x.need<1||x.need>x.count)fail('El rol '+x.name+' exige más decisiones que personas tiene, o ninguna.')
 return ruleWire(r)
}
function strict(raw,format,build,what){
 let data
 try{
  data=JSON.parse(raw)
  if(data?.format!==format||build(data)!==raw)throw Error()
 }catch{fail(what+' incompatible o alterada.')}
 return data
}
export const readRule=raw=>strict(raw,ruleFormat,buildRule,'Regla')
const ruleFileWire=({rule,jws})=>JSON.stringify({format:ruleFileFormat,rule,jws})
export const buildRuleFile=(rule,jws)=>ruleFileWire({rule,jws})
// One file with the exact signed text and its evidence. Not trusted by itself.
export function readRuleFile(raw){
 const {rule,jws}=strict(raw,ruleFileFormat,x=>typeof x.rule==='string'&&typeof x.jws==='string'?ruleFileWire(x):'','Regla')
 return {raw:rule,jws}
}
export const expired=(rule,now=new Date())=>rule.until!==''&&now.toISOString().slice(0,10)>rule.until
export function buildAct(a){
 if(!digest(a.rule)||!digest(a.document?.sha256)||!Number.isSafeInteger(a.document.size)||a.document.size<0)fail('Referencia inválida.')
 if(!text(a.member,80)||!text(a.role,60)||!['aprobado','rechazado'].includes(a.decision))fail('Decisión inválida.')
 if(a.note!==''&&!text(a.note,500))fail('La observación admite hasta 500 caracteres en una línea.')
 if(a.decision==='rechazado'&&!a.note)fail('Explica el motivo del rechazo.')
 if(typeof a.at!=='string'||Number.isNaN(Date.parse(a.at))||new Date(a.at).toISOString()!==a.at)fail('Hora inválida.')
 return JSON.stringify({format:actFormat,rule:a.rule,document:{size:a.document.size,sha256:a.document.sha256},member:a.member,role:a.role,decision:a.decision,note:a.note,at:a.at})
}
const fileWire=({act,jws})=>JSON.stringify({format:fileFormat,act,jws})
export const buildActFile=(act,jws)=>fileWire({act,jws})
export function readActFile(raw){
 const {act,jws}=strict(raw,fileFormat,x=>typeof x.act==='string'&&typeof x.jws==='string'?fileWire(x):'','Decisión')
 return {raw:act,jws,act:strict(act,actFormat,buildAct,'Decisión')}
}
// decisions: [{member,decision}] already authenticated for this rule and document.
export function evaluate(rule,decisions){
 const refused=new Set(decisions.filter(d=>d.decision==='rechazado').map(d=>d.member))
 // A refusal prevails over an approval by the same person. Times are only declared.
 const approved=new Set(decisions.filter(d=>d.decision==='aprobado'&&!refused.has(d.member)).map(d=>d.member))
 const roles=rule.roles.map(({name,need})=>{
  const people=rule.members.filter(m=>m.role===name).map(m=>m.name)
  return {role:name,need,approved:people.filter(p=>approved.has(p)),refused:people.filter(p=>refused.has(p)),waiting:people.filter(p=>!approved.has(p)&&!refused.has(p))}
 })
 const state=refused.size?'rechazado':roles.every(r=>r.approved.length>=r.need)?'aprobado':'incompleto'
 return {state,roles}
}
// Remember the newest revision seen for each authority and scope. No way back.
const store='sello1:rules'
export async function acceptRule(authority,rule,hash,own=false){
 if(!navigator.locks)fail('El navegador no permite coordinar cambios. Usa un navegador compatible.')
 await navigator.locks.request('sello-rules',()=>{
  let seen
  try{
   seen=JSON.parse(localStorage.getItem(store)||'[]')
   if(!Array.isArray(seen)||!seen.every(x=>digest(x.authority)&&text(x.scope,120)&&Number.isSafeInteger(x.revision)&&digest(x.hash)))throw Error()
  }catch{fail('El registro local de reglas está dañado. No se sobrescribió.')}
  const old=seen.find(x=>x.authority===authority&&same(x.scope)===same(rule.scope))
  if(old&&rule.revision<old.revision)fail('Esta regla es anterior a la revisión '+old.revision+' que ya se usó en este navegador.')
  if(old&&rule.revision===old.revision&&hash!==old.hash)fail(own?'Ya firmaste otra regla con la revisión '+rule.revision+'. Aumenta el número de revisión.':'Hay dos reglas distintas con la revisión '+rule.revision+'. Consulta a la autoridad.')
  if(old?.hash===hash)return
  localStorage.setItem(store,JSON.stringify([...seen.filter(x=>x!==old),{authority,scope:rule.scope,revision:rule.revision,hash}]))
 })
}
