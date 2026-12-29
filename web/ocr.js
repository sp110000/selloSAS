import create from 'tesseract.js-core/tesseract-core-lstm.js'
import {gunzipSync} from 'fflate'
let mod,api
const decode=s=>gunzipSync(Uint8Array.from(atob(s),v=>v.charCodeAt(0)))
self.onmessage=async ({data})=>{
 try{
  if(!api){
   mod=await create({wasmBinary:decode(data.core),print(){},printErr(){}})
   mod.FS.writeFile('/spa.traineddata',decode(data.lang))
   api=new mod.TessBaseAPI()
   if(api.Init('/','spa',1)!==0)throw Error()
   api.SetPageSegMode(6)
  }
  const {pixels,w,h}=data
  const ptr=mod._malloc(w*h)
  if(!ptr)throw Error()
  try{
   for(let n=0;n<w*h;n++){
    const i=n*4
    mod.HEAPU8[ptr+n]=(77*pixels[i]+150*pixels[i+1]+29*pixels[i+2])>>8
   }
   api.SetImage(ptr,w,h,1,w)
   api.SetSourceResolution(180)
   const text=api.GetUTF8Text().trim()
   postMessage({text,confidence:api.MeanTextConf()})
  }finally{api.Clear();mod._free(ptr)}
 }catch{postMessage({error:true})}
}
