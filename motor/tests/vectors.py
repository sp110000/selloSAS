"""Create public verification fixtures using a disposable isolated session keyring."""
from accept import ctypes,block_network,run,Path,os,json
assert os.uname().machine=='x86_64' and ctypes.CDLL(None).syscall(250,1,0)>0
block_network()
p=Path('vectors')
doc=p/'ejemplo.txt'
with doc.open('x') as f:f.write('SELLO · prueba pública de integridad documental.\n')
pins={}
for a in ['Ed25519','ML-DSA-65']:
    fp=run('crear',a)['huella']
    try:
        pins[a]=fp
        ev=p/(a+'.jws')
        run('firmar',a,fp,doc,ev)
        run('verificar',a,doc,ev,fp)
    finally:run('retirar',fp)
with (p/'huellas.json').open('x') as f:json.dump(pins,f,indent=2)
