"""End-to-end update with an ephemeral Ed25519 identity in the actual offline app."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from playwright.sync_api import sync_playwright,expect
import os,secrets
import actualizar as updater
from instalar import CURRENT,install

def rejects(call):
    try:
        call()
    except ValueError as e:
        print('Rechazo esperado', e)
        return
    raise AssertionError('Operación inválida aceptada')

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    folder=Path(tmp)/'installed'
    pkg=Path(tmp)/'package'
    pkg.mkdir()
    source=Path(__file__).resolve().parents[1]/'web/dist/index.html'
    current=install(folder,source,CURRENT)
    original=current.read_bytes()
    target=pkg/'SELLO.html'
    data=original+b'\n<!-- local integration test -->'
    target.write_bytes(data)
    raw=updater.manifest('1.90.1',data)
    manifest=pkg/'release.json'
    manifest.write_bytes(raw)
    sig=pkg/'release.json.sello.jws'
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
    p=browser.new_page()
    issues=[]
    p.context.set_offline(True)
    p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
    p.on('pageerror',lambda e:issues.append(str(e)))
    p.goto(current.as_uri())
    def click(action):
        p.locator('[data-action='+action+']').first.click()
    password=secrets.token_urlsafe(24)
    def identity():
        click('page4')
        p.fill('#password',password)
        p.fill('#confirm',password)
        click('create')
        expect(p.locator('#warning')).to_contain_text('Clave creada',timeout=30000)
        return p.locator('code').first.inner_text()
    def sign(document,dest):
        click('page1')
        if p.locator('[data-action=clear]').count():click('clear')
        p.set_input_files('#picker',document)
        p.fill('#password',password)
        click('run')
        with p.expect_download() as ev:click('all')
        ev.value.save_as(dest)
    def request(name,old,new):
        folder=Path(tmp)/name
        folder.mkdir()
        (folder/'rotation.json').write_bytes(updater.rotation(old,new))
        return folder
    # Two browser profiles hold the current and the next distribution identity.
    pin=identity()
    sign(manifest,sig)
    first=p
    second=browser.new_context(offline=True)
    p=second.new_page()
    p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
    p.on('pageerror',lambda e:issues.append(str(e)))
    # SELLO asks before replacing saved results.
    for tab in (first,p):tab.on('dialog',lambda d:d.accept())
    p.goto(current.as_uri())
    next_pin=identity()
    turn=request('rotation',pin,next_pin)
    back=request('back',next_pin,pin)
    sign(turn/'rotation.json',turn/'rotation.nueva.jws')
    sign(back/'rotation.json',back/'rotation.actual.jws')
    future=Path(tmp)/'future'
    future.mkdir()
    newer=original+b'\n<!-- signed by the next identity -->'
    (future/'SELLO.html').write_bytes(newer)
    (future/'release.json').write_bytes(updater.manifest('1.90.2',newer))
    sign(future/'release.json',future/'release.json.sello.jws')
    p=first
    sign(turn/'rotation.json',turn/'rotation.actual.jws')
    sign(back/'rotation.json',back/'rotation.nueva.jws')
    later=Path(tmp)/'later'
    later.mkdir()
    (later/'SELLO.html').write_bytes(newer)
    (later/'release.json').write_bytes(updater.manifest('1.90.2',newer))
    sign(later/'release.json',later/'release.json.sello.jws')
    assert not issues,issues
    browser.close()
    def run(cmd,arg=pkg):return updater.run(folder,cmd,arg)
    run('confiar',pin)
    rejects(lambda:run('confiar',pin))
    rejects(lambda:install(folder,source,CURRENT))
    evidence=sig.read_bytes()
    rejects(lambda:updater.validate(raw,evidence,data,updater.encode(os.urandom(32))))
    sig.write_bytes(evidence[:-4]+(b'A' if evidence[-4]!=65 else b'B')+evidence[-3:])
    rejects(lambda:run('aplicar'))
    sig.write_bytes(evidence)
    manifest.write_bytes(raw+b' ')
    rejects(lambda:run('aplicar'))
    manifest.write_bytes(raw)
    target.write_bytes(data+b'!')
    rejects(lambda:run('aplicar'))
    target.write_bytes(data)
    assert '1.90.1' in run('comprobar')
    assert current.read_bytes()==original
    real=updater.replace
    def failure(path,content):
        if path==current and content==data:
            real(path,b'partial')
            raise OSError('simulated write error')
        real(path,content)
    with patch.object(updater,'replace',failure):
        try:run('aplicar')
        except OSError:pass
        else:raise AssertionError()
    assert current.read_bytes()==original
    assert 'Activa '+CURRENT in run('estado')
    def interrupt(path,content):
        real(path,content)
        if path==current:raise Interrupted()
    class Interrupted(Exception):pass
    with patch.object(updater,'replace',interrupt):
        try:run('aplicar')
        except Interrupted:pass
        else:raise AssertionError()
    assert current.read_bytes()==data and 'Activa 1.90.1' in run('estado')
    rejects(lambda:run('aplicar'))
    run('volver')
    assert current.read_bytes()==original
    rejects(lambda:run('aplicar'))
    # Rotation needs both signatures and keeps the version ceiling.
    rejects(lambda:run('aplicar',future))
    rejects(lambda:updater.rotation(pin,pin))
    state=folder/'.sello-updates/state.json'
    before=state.read_bytes()
    for name in ('rotation.actual.jws','rotation.nueva.jws'):
        good=(turn/name).read_bytes()
        other='rotation.nueva.jws' if 'actual' in name else 'rotation.actual.jws'
        (turn/name).write_bytes((turn/other).read_bytes())
        rejects(lambda:run('rotar',turn))
        (turn/name).unlink()
        rejects(lambda:run('rotar',turn))
        (turn/name).write_bytes(good)
    document=(turn/'rotation.json').read_bytes()
    (turn/'rotation.json').write_bytes(document+b' ')
    rejects(lambda:run('rotar',turn))
    (turn/'rotation.json').write_bytes(document)
    rejects(lambda:run('rotar',back))
    assert state.read_bytes()==before
    assert next_pin in run('rotar',turn)
    rejects(lambda:run('rotar',turn))
    rejects(lambda:run('rotar',back))
    status=run('estado')
    assert next_pin in status and 'Activa '+CURRENT in status and 'Máxima 1.90.1' in status
    rejects(lambda:run('aplicar'))
    rejects(lambda:run('aplicar',later))
    assert current.read_bytes()==original
    run('aplicar',future)
    assert current.read_bytes()==newer
    run('volver')
    assert current.read_bytes()==original
    rejects(lambda:run('rotar',back))
    # Fingerprints that start with a dash must survive the command line.
    dash='-'+'A'*42
    cli=Path(tmp)/'cli'
    install(cli,source,CURRENT)
    updater.main(['--carpeta',str(cli),'confiar',dash])
    assert dash in updater.run(cli,'estado')
    updater.main(['preparar-rotacion',str(cli),dash,pin])
    assert (cli/'rotation.json').read_bytes()==updater.rotation(dash,pin)
    print('ROTATION OK · dos firmas, clave anterior retirada, versión máxima conservada')
    print('UPDATE OK · firma desde SELLO, sustitución, recuperación y reversión offline')
