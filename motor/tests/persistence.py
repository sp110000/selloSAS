"""Linux CLI regression, encrypted age store. Secrets enter through a pseudoterminal."""
from accept import block_network, run, BIN
from pathlib import Path
import pexpect, tempfile, secrets, json, time, os
password=secrets.token_urlsafe(32)
def private(*args,expected=0,pw=password):
    proc=pexpect.spawn(str(BIN),list(args),encoding='utf-8',timeout=60,echo=False)
    for _ in range(2 if args[0]=='boveda' else 1):
        proc.expect_exact('Frase de protección: ')
        proc.sendline(pw)
    proc.expect(pexpect.EOF)
    out=proc.before.strip()
    proc.close()
    assert proc.exitstatus==expected,(args,proc.exitstatus,out)
    if not expected:return json.loads(out)
block_network()
with tempfile.TemporaryDirectory() as d:
    os.chdir(d)
    ed,ml='Ed25519','ML-DSA-65'
    Path('acta').write_bytes(b'Acta de prueba')
    admin=private('boveda',ml,'admin')['huella']
    old=private('boveda',ed,'old')['huella']
    new=private('boveda',ml,'new')['huella']
    assert Path('old').read_bytes().startswith(b'age-encryption.org/v1')
    private('sellar',ed,'old',old,'acta','fail',expected=1,pw='x'*23)
    private('sellar',ed,'old',new,'acta','fail',expected=1)
    assert not Path('fail').exists()
    private('sellar',ed,'old',old,'acta','antes')
    private('sellar',ml,'new',new,'acta','despues')
    def register(revision,until):
        name='reg'+str(revision)
        keys=[dict(alg=ed,fp=old,active=revision==1)]
        if revision>1:keys.append(dict(alg=ml,fp=new,active=True))
        Path(name).write_text(json.dumps(dict(v=1,scope='archivo',revision=revision,until=until,keys=keys,**{'from':1})))
        private('autorizar',ml,'admin',admin,name,name+'.jws')
    now=int(time.time())
    register(1,now+3600)
    register(2,now+3600)
    register(3,now-1)
    def verify(a,s,r,code,rev=None,scope='archivo',authority=admin):
        name='reg'+str(r)
        run('validar',a,'acta',s,ml,authority,scope,str(rev or r),name,name+'.jws',code=code)
    verify(ed,'antes',1,0)
    verify(ml,'despues',1,2)
    verify(ed,'antes',2,5)
    verify(ml,'despues',2,0)
    verify(ed,'antes',1,1,rev=2)
    verify(ml,'despues',2,1,scope='otro')
    verify(ml,'despues',2,1,authority=new)
    verify(ml,'despues',3,1)
    run('verificar',ml,'reg2','reg2.jws',admin,code=1)
    Path('reg2').write_bytes(Path('reg2').read_bytes()+b' ')
    verify(ml,'despues',2,1)
    print("OK: encrypted persistence, wrong password, substitution, policy, rotation, retirement, stale revision, scope, authority, expiry, purpose and altered policy")
