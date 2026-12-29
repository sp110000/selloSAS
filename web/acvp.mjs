// Solo vectores públicos. Nunca inyectar aleatoriedad de prueba en la aplicación.
import {ml_dsa65 as ml} from '@noble/post-quantum/ml-dsa.js'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hex=x=>Uint8Array.from(Buffer.from(x,'hex'))
for(const [i,mode,digest,total] of [
 [2,'sigGen','ba88872cab864233a00a440bd8702fc6592ab28c46f556d608c82e36a6b0d3b6',30],
 [3,'sigVer','4854f7925098fab1a5d934ad9d18c7173588257fded326749977630d5fe9173a',15]
]){
 const input=readFileSync(process.argv[i])
 assert.equal(createHash('sha256').update(input).digest('hex'),digest)
 const data=JSON.parse(input)
 assert.equal(data.mode,mode)
 let count=0
 for(const g of data.testGroups){
  if(g.parameterSet!=='ML-DSA-65'||g.signatureInterface!=='external'||g.preHash!=='pure')continue
  for(const t of g.tests){
   const context=hex(t.context),msg=hex(t.message),sig=hex(t.signature)
   if(mode==='sigGen'){
    const extraEntropy=g.deterministic?false:hex(t.rnd)
    assert.deepEqual(ml.sign(msg,hex(t.sk),{context,extraEntropy}),sig)
   }
   assert.equal(ml.verify(sig,msg,hex(t.pk),{context}),mode==='sigGen'||t.testPassed)
   count++
  }
 }
 assert.equal(count,total)
 console.log(mode,count)
}
