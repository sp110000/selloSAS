import qrcode from 'qrcode-generator'
import jsQR from 'jsqr'
const tag='SELLO:1:'
export async function reference(data){
 const raw=typeof data==='string'?new TextEncoder().encode(data):data
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),v=>v.toString(16).padStart(2,'0')).join('')
}
export function downloadQR(payload,save){
 const qr=qrcode(0,'M')
 qr.addData(tag+payload,'Byte')
 qr.make()
 const canvas=document.createElement('canvas'),n=qr.getModuleCount(),scale=10
 canvas.width=canvas.height=(n+8)*scale
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.fillStyle='black'
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))ctx.fillRect((j+4)*scale,(i+4)*scale,scale,scale)
 canvas.toBlob(blob=>{if(blob)save('SELLO-QR-'+payload.split(':')[0]+'.png',blob,'image/png')},'image/png')
}
export async function readQR(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>16777216)throw Error('Elige un QR PNG, JPEG o WebP de hasta 16 MiB.')
 const bitmap=await createImageBitmap(file)
 try{
  const canvas=document.createElement('canvas'),ratio=Math.min(1,1800/Math.max(bitmap.width,bitmap.height))
  canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
  const {data,width,height}=ctx.getImageData(0,0,canvas.width,canvas.height)
  const code=jsQR(data,width,height)?.data
  if(!code?.startsWith(tag))throw Error('No se encontró un QR de SELLO. Usa una imagen nítida con el borde completo.')
  const match=/^(ED):([\w-]+\.[\w-]+\.[\w-]+)$|^(ML|PDF):([0-9a-f]{64})$/.exec(code.slice(tag.length))
  if(!match||code.length>1400)throw Error('El código no tiene el formato de SELLO v1.')
  return {type:match[1]||match[3],value:match[2]||match[4]}
 }finally{bitmap.close()}
}
