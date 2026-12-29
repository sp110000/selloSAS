import {build} from 'esbuild'
import {readFileSync as read,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const base=read('../design/SELLO_0.1.1.html','utf8')
const logo=base.match(/const logo='([^']+)'/)[1]
const css=base.split('<style>')[1].split('</style>')[0]
const pack=async(entry,define={})=>(await build({entryPoints:[entry],bundle:true,write:false,format:'iife',minify:true,charset:'utf8',target:'es2022',define})).outputFiles[0].text
const deps=['@noble/curves','@noble/hashes','@noble/post-quantum','jose','fflate']
const licenses=deps.map(name=>name+'\n'+read('node_modules/'+name+'/LICENSE'+(name==='jose'?'.md':''),'utf8')).join('\n\n')
const js=(await pack('app.js',{ENGINE:JSON.stringify(await pack('engine.js')),NOTICES:JSON.stringify(licenses)})).replace(/<\/script/gi,'<\\/script')
const hash=createHash('sha256').update(js).digest('base64')
const csp="default-src 'none'; script-src 'sha256-"+hash+"'; style-src 'unsafe-inline'; img-src data: blob:; worker-src blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'"
mkdirSync('dist',{recursive:true})
writeFileSync('dist/index.html',`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${csp}"><title>SELLO · Protección documental</title><style>${css}${read('app.css')}</style><body><img alt="" hidden id="logo" src="${logo}"><div id="app"></div><dialog id="dialog"></dialog><input hidden type="file" multiple id="picker"><input hidden type="file" multiple webkitdirectory id="folder"><script>${js}</script></body></html>`)
