"""Linux integration tests. Use a dedicated test keyring, never production credentials."""
import base64,ctypes,errno,hashlib,json,os,struct,subprocess,sys,tempfile,zlib
from pathlib import Path
from contextlib import contextmanager
HERE=Path(__file__).resolve().parent
BIN=Path(sys.argv[1]).resolve()
count=0
def run(*args,code=0):
    global count
    r=subprocess.run([BIN,*args],capture_output=True,timeout=240)
    assert r.returncode==code,(args,r.returncode,r.stderr[:300])
    count+=1
    return json.loads(r.stdout) if r.stdout else {}
def block_network():
    # All sockets prohibited in the session-only suite. Default backend needs local D-Bus.
    lib=ctypes.CDLL('libseccomp.so.2')
    lib.seccomp_init.restype=ctypes.c_void_p
    ctx=ctypes.c_void_p(lib.seccomp_init(0x7fff0000))
    assert ctx.value
    for name in [b'socket',b'connect',b'sendto',b'sendmsg',b'io_uring_setup']:
        nr=lib.seccomp_syscall_resolve_name(name)
        assert nr>=0 and lib.seccomp_rule_add(ctx,0x50000|errno.EPERM,nr,0)==0
    assert lib.seccomp_load(ctx)==0
    lib.seccomp_release(ctx)
def png(rgb):
    def part(t,d):return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    return b'\x89PNG\r\n\x1a\n'+part(b'IHDR',struct.pack('>IIBBBBB',1,1,8,2,0,0,0))+part(b'IDAT',zlib.compress(b'\0'+rgb))+part(b'IEND',b'')
def pdf():
    data=b'%PDF-1.4\n'
    offsets=[]
    for i,obj in enumerate([b'<< /Type /Catalog /Pages 2 0 R >>',b'<< /Type /Pages /Count 1 /Kids [3 0 R] >>',b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << >> >>'],1):
        offsets.append(len(data))
        data+=str(i).encode()+b' 0 obj\n'+obj+b'\nendobj\n'
    pos=len(data)
    data+=b'xref\n0 4\n0000000000 65535 f \n'
    for off in offsets:data+=f'{off:010} 00000 n \n'.encode()
    return data+f'trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n{pos}\n%%EOF\n'.encode()
def encode(b):return base64.urlsafe_b64encode(b).rstrip(b'=')
def decode(b):return base64.urlsafe_b64decode(b+b'==')
def suite(folder,alg,other):
    p=folder/alg
    p.mkdir()
    fp=run('crear',alg)['huella']
    try:
        for name,data in [('empty',b''),('a.pdf',pdf()),('a.png',png(b'abc')),('big',b'x'*2100001)]:
            f=p/name
            f.write_bytes(data)
            ev=p/(name+'.jws')
            stamp=f.stat().st_mtime_ns
            r=run('firmar',alg,fp,f,ev)
            assert r['firma_bytes']==(64 if alg=='Ed25519' else 3309)
            assert f.read_bytes()==data and f.stat().st_mtime_ns==stamp
            assert run('verificar',alg,f,ev,fp)['integridad']=='coincide'
            assert run('verificar',alg,f,ev,code=2)['clave']=='desconocida'
            run('verificar',alg,f,ev,'A'*43,code=2)
            run('verificar',other,f,ev,fp,code=1)
            run('firmar',alg,fp,f,ev,code=1)
            f.write_bytes(png(b'abd') if name=='a.png' else (data[:-1]+b'?' if data else b'?'))
            assert run('verificar',alg,f,ev,fp,code=3)['integridad']=='diferente'
            f.write_bytes(data)
            bad=p/'bad'
            h,m,s=ev.read_bytes().split(b'.')
            bad.write_bytes(b'.'.join((h,m,encode(bytes([decode(s)[0]^1])+decode(s)[1:]))))
            assert run('verificar',alg,f,bad,fp,code=4)['integridad']=='indeterminada'
            for corrupt in [b'x'*16385,b'bad',b'.'.join((encode(b'{"alg":"none",'+decode(h)[1:]),m,s)),b'.'.join((h,encode(decode(m).replace(b'"v":1',b'"v":2')),s))]:
                bad.write_bytes(corrupt)
                run('verificar',alg,f,bad,fp,code=1)
            if name=='a.pdf':
                independent=p/'independent'
                pin=subprocess.check_output(['node',HERE/'cross.mjs',f,ev,independent,fp],text=True).strip()
                run('verificar',alg,f,independent,pin)
                print(alg,'PDF',len(data),'firma',r['firma_bytes'],'JWS',r['evidencia_bytes'])
                for src,pin_id in [(independent,pin),(ev,fp)]:
                    assert run('verificar',alg,f,src,pin_id)['firma_valida']
        link=p/'link'
        if os.name!='nt': link.symlink_to(f)
        run('firmar',alg,fp,link,p/'new',code=1)
        run('firmar',alg,fp,f,f,code=1)
    finally:
        run('retirar',fp)
    run('firmar',alg,fp,f,p/'after',code=1)
    run('verificar',alg,f,ev,fp)
if __name__=='__main__':
    if '--session' in sys.argv:
        assert os.uname().machine=='x86_64'
        assert ctypes.CDLL(None).syscall(250,1,0)>0 # KEYCTL_JOIN_SESSION_KEYRING
        block_network()
    with tempfile.TemporaryDirectory() as d:
        suite(Path(d),'ML-DSA-65','Ed25519')
        suite(Path(d),'Ed25519','ML-DSA-65')
        run('crear','hybrid',code=1)
    print('OK',count,'CLI invocations')
