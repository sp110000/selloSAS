// Keep filenames, raw evidence, paths and secret material out of portable reports.
export async function reportPDF(url,items,save,forensic=false){
 const worker=new Worker(url)
 try{
  const bytes=await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>reject(Error('Tiempo de generación agotado.')),90000)
   worker.onerror=()=>{clearTimeout(timeout);reject(Error('No se pudo crear el informe.'))}
   worker.onmessage=({data})=>{clearTimeout(timeout);if(data.error)reject(Error(data.error));else resolve(data.report)}
   worker.postMessage({mode:'report',items,forensic})
  })
  save(forensic?'SELLO-Forense.pdf':'SELLO-Verifica.pdf',bytes,'application/pdf')
 }finally{worker.terminate()}
}
