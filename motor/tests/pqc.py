"""Run NIST ACVP public verification cases and two-provider SLH-DSA probe offline."""
from pathlib import Path
import json, subprocess as sp, tempfile, sys
from cryptography.hazmat.primitives.asymmetric.mldsa import MLDSA65PublicKey
from cryptography.hazmat.primitives.serialization import Encoding,PublicFormat
from accept import block_network
block_network()
root=Path(__file__).parent.resolve()
data=json.loads(Path(sys.argv[1]).read_bytes())
assert data['revision']=='FIPS204' and data['mode']=='sigVer'
with tempfile.TemporaryDirectory() as tmp:
    def ossl(*args):
        return sp.run(['openssl',*args],cwd=tmp,capture_output=True)
    p=Path(tmp)
    def write(name,b): (p/name).write_bytes(b)
    cases=[]
    for g in data['testGroups']:
        if g['parameterSet']!='ML-DSA-65' or g['signatureInterface']!='external' or g['preHash']!='pure':continue
        for t in g['tests']:
            key=MLDSA65PublicKey.from_public_bytes(bytes.fromhex(t['pk']))
            write('pub',key.public_bytes(Encoding.DER,PublicFormat.SubjectPublicKeyInfo))
            for f in ['message','signature']:write(f,bytes.fromhex(t[f]))
            opt=['-pkeyopt','hexcontext-string:'+t['context']] if t['context'] else []
            r=ossl('pkeyutl','-verify','-pubin','-inkey','pub','-rawin','-in','message','-sigfile','signature',*opt)
            assert r.returncode==int(not t['testPassed']) and b'Signature Verified' in r.stdout or (not t['testPassed'] and r.returncode==1 and b'Verification Failure' in r.stdout),(r.stdout,r.stderr)
            cases.append(t['tcId'])
    assert cases==list(range(31,46))
    print('ACVP ML-DSA-65',len(cases))
    # Ephemeral test key passes only through pipes. Do not print it.
    alg='SLH-DSA-SHA2-128s'
    sk=ossl('genpkey','-algorithm',alg)
    assert not sk.returncode
    def with_key(*args):
        return sp.run(['openssl',*args],cwd=tmp,input=sk.stdout,capture_output=True,check=True).stdout
    public=with_key('pkey','-pubout','-outform','DER')
    write('message',b'SELLO 1.0 SLH-DSA')
    write('signature',with_key('pkeyutl','-sign','-inkey','/dev/stdin','-rawin','-in','message'))
    write('pub',public)
    v=ossl('pkeyutl','-verify','-rawin','-in','message','-pubin','-inkey','pub','-sigfile','signature')
    assert v.returncode==0,v.stderr
    sp.run(['node',root/'slh.mjs',tmp],check=True)
    catalog=ossl('list','-signature-algorithms').stdout.decode()
    print('Composite ML-DSA listed:',any('composite' in l.lower() or 'mldsa65-ed25519' in l.lower() for l in catalog.splitlines()))
