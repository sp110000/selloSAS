import {PDF,P12Signer,StandardFonts,rgb} from '@libpdf/core'
import {Certificate,ContentInfo,SignedData,CertificateChainValidationEngine} from 'pkijs'
import {fromBER} from 'asn1js'

class PdfError extends Error {}
const requirePdf=(condition,msg='Estructura PDF o firma no admitida.')=>{if(!condition)throw new PdfError(msg)}
const bytes=async file=>new Uint8Array(await file.arrayBuffer())
const hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join('').toUpperCase()
const hash=async b=>new Uint8Array(await crypto.subtle.digest('SHA-256',b))
const ext=(cert,oid)=>cert.extensions?.find(e=>e.extnID===oid)?.parsedValue
const name=dn=>String(dn.typesAndValues.find(v=>v.type==='2.5.4.3')?.value.valueBlock.value||'Sin nombre común').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,150)
const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>b[i]===v)
async function certificate(cert){
 const start=cert.notBefore.value,end=cert.notAfter.value,now=new Date()
 const usage=ext(cert,'2.5.29.15')
 const key=await cert.getPublicKey()
 const {name:kind,modulusLength,namedCurve}=key.algorithm
 requirePdf((kind.startsWith('RSA')&&modulusLength>=2048)||(kind==='ECDSA'&&['P-256','P-384','P-521'].includes(namedCurve)),'Clave no compatible o de tamaño insuficiente.')
 requirePdf(!ext(cert,'2.5.29.19')?.cA&&(!usage||(usage.valueBlock.valueHexView[0]&192)),'El certificado no permite firma de documentos.')
 return {subject:name(cert.subject),issuer:name(cert.issuer),start:start.toISOString(),end:end.toISOString(),
  validity:now<start?'Aún no vigente':now>end?'Vencido':'Vigente según reloj local',
  algorithm:namedCurve||'RSA '+modulusLength,fp:hex(await hash(cert.toSchema().toBER(false)))}
}
async function anchor(file){
 if(!file)return null
 requirePdf(file.size<=1024*1024,'Certificado raíz demasiado grande.')
 let der=await bytes(file)
 if(der[0]===45){
  const text=new TextDecoder().decode(der).trim()
  const pem=text.match(/^-----BEGIN CERTIFICATE-----([a-zA-Z0-9+/=\s]+)-----END CERTIFICATE-----$/)
  requirePdf(pem,'Selecciona una sola raíz X.509.')
  der=Uint8Array.from(atob(pem[1]),x=>x.charCodeAt(0))
 }
 const root=Certificate.fromBER(der)
 requirePdf(ext(root,'2.5.29.19')?.cA&&root.issuer.isEqual(root.subject)&&await root.verify(),'Raíz inválida. Usa una CA autofirmada confirmada por otra vía.')
 return root
}
async function chain(cert,certs,root){
 if(!root)return 'Sin anclaje independiente'
 try{
  const pool=certs.filter(c=>c instanceof Certificate&&c!==cert&&!equal(c.tbsView,root.tbsView))
  const result=await new CertificateChainValidationEngine({certs:[...pool,cert],trustedCerts:[root]}).verify({passedWhenNotRevValues:true})
  return result.result?'Cadena hasta la raíz indicada':'Cadena no validada'
 }catch{return 'Cadena no validada'}
}
async function load(data){
 requirePdf(data.length>=8&&new TextDecoder().decode(data.subarray(0,5))==='%PDF-','No se reconoce un PDF.')
 const pdf=await PDF.load(data)
 requirePdf(!pdf.isEncrypted&&!pdf.recoveredViaBruteForce,'El PDF está cifrado o necesita reparación.')
 return pdf
}
async function verifyField(field,source,root){
 const d=field.getSignatureDict()
 requirePdf(d?.getName('SubFilter')?.value==='ETSI.CAdES.detached','Perfil PDF no compatible. Se requiere ETSI.CAdES.detached.')
 const ranges=d.getArray('ByteRange')?.toArray().map(v=>v.value)
 requirePdf(ranges?.length===4&&ranges.every(Number.isSafeInteger))
 const [first,left,right,size]=ranges,last=right+size
 requirePdf(first===0&&left>0&&right>left&&size>0&&last<=source.length,'Cobertura de firma inválida.')
 const cms=d.getString('Contents')?.bytes
 requirePdf(cms?.length&&cms.length<=4194304&&right-left===2+cms.length*2,'Formato de firma PDF no admitido.')
 const excluded=new TextDecoder().decode(source.subarray(left,right))
 requirePdf(excluded.toUpperCase()==='<'+hex(cms)+'>','El intervalo excluido no corresponde a la firma.')
 requirePdf(/%%EOF\s*$/.test(new TextDecoder().decode(source.subarray(Math.max(0,last-128),last))),'La revisión no termina correctamente.')
 const asn=fromBER(cms)
 requirePdf(asn.offset>0&&cms.subarray(asn.offset).every(x=>x===0))
 const info=new ContentInfo({schema:asn.result})
 requirePdf(info.contentType==='1.2.840.113549.1.7.2')
 const signed=new SignedData({schema:info.content})
 requirePdf(!signed.encapContentInfo.eContent&&signed.encapContentInfo.eContentType==='1.2.840.113549.1.7.1'&&signed.signerInfos.length===1)
 const signer=signed.signerInfos[0]
 requirePdf(signer.digestAlgorithm.algorithmId==='2.16.840.1.101.3.4.2.1','Perfil de resumen no admitido. Se requiere SHA-256.')
 const attrs=signer.signedAttrs?.attributes||[]
 const one=oid=>{
  const found=attrs.filter(a=>a.type===oid)
  requirePdf(found.length===1&&found[0].values.length===1,'Atributos CAdES incompletos o ambiguos.')
  return found[0].values[0]
 }
 requirePdf(one('1.2.840.113549.1.9.3').valueBlock.toString()==='1.2.840.113549.1.7.1')
 one('1.2.840.113549.1.9.4')
 const ess=one('1.2.840.113549.1.9.16.2.47').valueBlock.value[0].valueBlock.value[0].valueBlock.value
 const data=new Uint8Array(left+size)
 data.set(source.subarray(0,left));data.set(source.subarray(right,last),left)
 let result
 try{result=await signed.verify({signer:0,data:data.buffer,checkChain:false,extendedMode:true})}catch{}
 requirePdf(result?.signatureVerified&&result.signerCertificate,'Firma inválida o contenido modificado. No se pudo verificar la revisión.')
 const cert=result.signerCertificate,details=await certificate(cert)
 requirePdf(ess[0].idBlock.tagNumber===4&&hex(ess[0].valueBlock.valueHexView)===details.fp,'La firma no corresponde al certificado declarado.')
 return {...details,coverage:last,trust:await chain(cert,signed.certificates,root)}
}
async function inspect(pdf,data,root){
 const fields=pdf.getForm()?.getSignatureFields().filter(f=>f.isSigned())||[]
 const records=[]
 for(const f of fields)records.push(await verifyField(f,data,root))
 records.sort((a,b)=>a.coverage-b.coverage)
 requirePdf(new Set(records.map(x=>x.coverage)).size===records.length,'Firmas duplicadas en una misma revisión.')
 return records
}
export async function processPdf({file,pfx,password,ca,mode,visible,png,mm,where,pages,placement,expectedSigner,expectedRoot}){
 const root=await anchor(ca)
 const meta={revocation:'Desconocida',time:'Sin sello temporal acreditado',root:root?hex(await hash(root.toSchema().toBER(false))):null}
 let source=await bytes(file)
 const pdf=await load(source)
 const prior=await inspect(pdf,source,root)
 if(mode==='stamp'){
  requirePdf(!prior.length&&!/\/(ByteRange|DocMDP)\b/.test(new TextDecoder('latin1').decode(source)),'Este PDF contiene firmas o restricciones. Usa el original sin firmar.')
  const all=pdf.getPages(),size=mm*72/25.4,image=pdf.embedPng(png)
  requirePdf(all.length>0)
  for(const page of pages===2?all:[pages?all.at(-1):all[0]]){
   const w=page.width-size,h=page.height-size
   requirePdf(w>=36&&h>=36&&!page.rotation,'Página girada o demasiado pequeña.')
   if(placement){
    const {x,y,width,height}=placement
    requirePdf([x,y].every(v=>Number.isFinite(v)&&v>=0&&v<=1))
    requirePdf([page.getMediaBox(),page.getCropBox()].every(r=>r.x===0&&r.y===0&&r.width===page.width&&r.height===page.height),'Márgenes PDF incompatibles con posicionamiento visual.')
    if(pages!==2||page===all[0])requirePdf(Math.abs(width-page.width)<0.01&&Math.abs(height-page.height)<0.01,'La geometría del PDF cambió.')
    page.drawImage(image,{width:size,height:size,x:x*w,y:(1-y)*h})
    continue
   }
   page.drawImage(image,{width:size,height:size,x:where===2?w/2:where%2?18:w-18,y:where===2?h/2:where>2?h-18:18})
  }
  const out=await pdf.save()
  await load(out)
  return {out}
 }
 const covered=prior.at(-1)?.coverage===source.length
 if(mode==='verify')return {...meta,records:prior,covered,digest:hex(await hash(source)).toLowerCase()}
 requirePdf(mode==='sign'&&pfx&&password,'Selecciona un PKCS#12 protegido y escribe su contraseña.')
 requirePdf(!prior.length||covered,'Hay cambios después de la última firma. Revisa el original.')
 requirePdf(!pdf.canSaveIncrementally()&&!pdf.getCatalog().has('Perms'),'El documento no admite una nueva firma de aprobación.')
 requirePdf(!visible||!prior.length,'La hoja visible solo puede añadirse antes de la primera firma. Para cofirmar elige invisible.')
 requirePdf(pfx.size<=8388608,'El contenedor PKCS#12 supera el límite de seguridad de 8 MiB.')
 const keyBytes=await bytes(pfx)
 let signer
 try{signer=await P12Signer.create(keyBytes,password,{buildChain:false})}
 catch{throw new PdfError('No se pudo abrir el PKCS#12. Revisa contraseña, formato y algoritmo.')}
 finally{keyBytes.fill(0)}
 const leaf=Certificate.fromBER(signer.certificate)
 const details=await certificate(leaf)
 requirePdf(expectedSigner===undefined||(details.fp===expectedSigner&&meta.root===expectedRoot),'Para reanudar usa el mismo certificado y la misma raíz.')
 requirePdf(details.validity==='Vigente según reloj local','Firma bloqueada. Certificado vencido o aún no vigente.')
 if(root){
  const path=await chain(leaf,signer.certificateChain.map(c=>Certificate.fromBER(c)),root)
  requirePdf(path==='Cadena hasta la raíz indicada','El certificado no encadena a la raíz seleccionada.')
 }
 if(visible){
  const page=pdf.addPage({size:'a4'})
  const line=(text,y,size=11)=>page.drawText(text,{x:46,y,size,font:StandardFonts.Helvetica,color:rgb(.09,.18,.31)})
  line('SELLO',748,26);line('Constancia de firma digital',695,19)
  line('Titular del certificado',640)
  line(details.subject.replace(/[^ -~À-ÿ]/g,'?').slice(0,58),617,13)
  line('Huella SHA-256 del certificado',567);line(details.fp,545,9)
  line('Verifique la firma digital integrada en el PDF.',470)
  line('Esta hoja por sí sola no acredita la autenticidad del documento.',448)
 }
 const signed=await pdf.sign({level:'B-B',signer,fieldName:'SELLO_'+crypto.randomUUID(),digestAlgorithm:'SHA-256',estimatedSize:32768})
 const out=signed.bytes
 requirePdf(!signed.warnings.length&&equal(out.subarray(0,source.length),source),'El documento no se pudo conservar de forma incremental.')
 const records=await inspect(await load(out),out,root)
 requirePdf(records.length===prior.length+1&&records.at(-1).fp===details.fp&&records.at(-1).coverage===out.length&&prior.every((v,i)=>v.fp===records[i].fp&&v.coverage===records[i].coverage),'Fallo de comprobación posterior a la firma.')
 requirePdf(!root||records.at(-1).trust==='Cadena hasta la raíz indicada','El certificado no encadena a la raíz seleccionada.')
 return {...meta,records,covered:true,out,digest:hex(await hash(out)).toLowerCase()}
}
async function generateReport(items,forensic){
 const doc=PDF.create(),date=new Date().toISOString()
 let page,y
 function sheet(){
  page=doc.addPage({size:'a4'})
  y=778
  text(forensic?'SELLO    /    FORENSE':'SELLO    /    VERIFICA',16)
  text(forensic?'Informe de comparación':'Informe local de verificación',21)
  text('Generado según el reloj del dispositivo (UTC)   '+date,10)
  text('Informe sin firma. Repita la verificación con los archivos originales.',10)
  y-=12
 }
 function text(value,size=11){
  for(const part of String(value).replace(/[^ -~À-ÿ]/g,'?').match(/.{1,72}/g)||[]){
   if(y<58)sheet()
   page.drawText(part,{x:48,y,size,font:StandardFonts.Helvetica,color:rgb(.08,.19,.31)})
   y-=size+7
  }
 }
 sheet()
 items.forEach((item,i)=>{
  if(y<335)sheet()
  text('Registro '+(i+1)+'    /    '+item.profile,14)
  for(const line of item.lines)text(line)
  y-=14
 })
 if(forensic){
  text('Comparación visual aproximada. Parejas inferidas por coincidencia u orden.',10)
  text('Una diferencia no demuestra fraude. Confirme el OCR con el original.',10)
  return doc.save()
 }
 text('Identidad legal y fecha de emisión sin acreditar.',10)
 text('Revocación desconocida. Sin sello temporal acreditado.',10)
 text('La integridad de los bytes no demuestra la veracidad del contenido.',10)
 return doc.save()
}

if(typeof self!=='undefined')self.onmessage=async({data})=>{
 try{
  if(data.mode==='report'){const report=await generateReport(data.items,data.forensic);self.postMessage({report});return}
  const result=await processPdf(data)
  self.postMessage(result,result.out?[result.out.buffer]:[])
 }catch(e){self.postMessage({error:e instanceof PdfError?e.message.slice(0,180):'No se pudo procesar el PDF o certificado. Comprueba el formato.'})}
}
