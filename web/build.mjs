import {gzipSync} from 'node:zlib'
import {build} from 'esbuild'
import {readdirSync,readFileSync as read,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const base=read('../design/SELLO_0.1.1.html','utf8')
const logo=base.match(/const logo='([^']+)'/)[1]
const css=base.split('<style>')[1].split('</style>')[0]
const pack=async(entry,define={})=>(await build({entryPoints:[entry],bundle:true,external:['fs','path'],write:false,format:'iife',minify:true,charset:'utf8',target:'es2022',define})).outputFiles[0].text
const manifest=JSON.parse(read('package-lock.json','utf8')).packages
const deps=Object.keys(manifest).filter(x=>x&&!x.includes('esbuild')&&!manifest[x].optional)
const licenses=deps.map(path=>path.endsWith('/spa')?read('spa-license.txt','utf8'):path==='node_modules/qrcode-generator'?read('qr-license.txt','utf8'):path+'\n'+read(path+'/'+readdirSync(path).find(f=>/^license/i.test(f)),'utf8')).join('\n\n')
const block=(id,buf)=>'<script type="application/octet-stream" id="'+id+'">'+buf.toString('base64')+'</script>'
const assets=block('lang',read('node_modules/@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz'))+
 block('core',gzipSync(read('node_modules/tesseract.js-core/tesseract-core-lstm.wasm')))+
 block('ocr',Buffer.from(await pack('ocr.js')))+
 block('pdfReader',Buffer.from(await pack('node_modules/pdfjs-dist/build/pdf.worker.mjs')))
const js=(await pack('app.js',{PDF_ENGINE:JSON.stringify(await pack("pades.js")),ENGINE:JSON.stringify(await pack('engine.js')),NOTICES:JSON.stringify(licenses)})).replace(/<\/script/gi,'<\\/script')
const hash=createHash('sha256').update(js).digest('base64')
const csp="default-src 'none'; font-src blob: data:; script-src 'wasm-unsafe-eval' 'sha256-"+hash+"'; style-src 'unsafe-inline'; img-src data: blob:; worker-src blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'"
mkdirSync('dist',{recursive:true})
writeFileSync('dist/index.html',`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${csp}"><title>SELLO · Protección documental</title><style>${css}${read('app.css')}</style><body><img alt="" hidden id="logo" src="${logo}"><div id="app"></div><dialog id="dialog"></dialog><input hidden type="file" multiple id="picker"><input hidden type="file" multiple webkitdirectory id="folder">${assets}<script>${js}</script></body></html>`)
