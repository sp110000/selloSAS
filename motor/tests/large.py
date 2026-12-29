"""Exerciser for logical stream length. This is not a physical disk benchmark."""
from accept import BIN, block_network, run
from pathlib import Path
import tempfile,time,ctypes,resource,os
assert os.uname().machine=="x86_64" and ctypes.CDLL(None).syscall(250,1,0)>0
block_network()
with tempfile.TemporaryDirectory() as d:
    f=Path(d)/'sparse'
    out=Path(d)/'sparse.jws'
    with f.open('wb') as stream:stream.truncate(10*1024**3)
    a='ML-DSA-65'
    fp=run('crear',a)['huella']
    try:
        start=time.monotonic()
        info=run('firmar',a,fp,f,out)
        mid=time.monotonic()
        assert int(info['bytes'])==f.stat().st_size
        assert run('verificar',a,f,out,fp)['integridad']=='coincide'
        print(info['bytes'],info['evidencia_bytes'],mid-start,time.monotonic()-mid,resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss)
    finally:run('retirar',fp)
