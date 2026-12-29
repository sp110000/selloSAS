import {slh_dsa_sha2_128s as slh} from '@noble/post-quantum/slh-dsa.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=f=>readFileSync(process.argv[2]+'/'+f);
const pub=read('pub').subarray(-32), sig=read('signature'), m=read('message');
assert(slh.verify(sig,m,pub));
m[0]^=1;
assert(!slh.verify(sig,m,pub));
console.log('SLH-DSA SHA2 128s',sig.length,'bytes');
