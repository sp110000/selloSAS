"""End-to-end update with an ephemeral Ed25519 identity in the actual offline app."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from playwright.sync_api import sync_playwright,expect
import os,secrets
import actualizar as updater
from instalar import install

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
    current=install(folder,source,'1.6.0')
    original=current.read_bytes()
    target=pkg/'SELLO.html'
    data=original+b'\n<!-- local integration test -->'
    target.write_bytes(data)
    raw=updater.manifest('1.6.1',data)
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
    click('page4')
    password=secrets.token_urlsafe(24)
    p.fill('#password',password)
    p.fill('#confirm',password)
    click('create')
    expect(p.locator('#warning')).to_contain_text('Clave creada',timeout=30000)
    pin=p.locator('code').first.inner_text()
    click('page1')
    p.set_input_files('#picker',manifest)
    p.fill('#password',password)
    click('run')
    with p.expect_download() as ev:click('all')
    ev.value.save_as(sig)
    assert not issues,issues
    browser.close()
    def run(cmd,arg=pkg):return updater.run(folder,cmd,arg)
    run('confiar',pin)
    rejects(lambda:run('confiar',pin))
    rejects(lambda:install(folder,source,'1.6.0'))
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
    assert '1.6.1' in run('comprobar')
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
    assert 'Activa 1.6.0' in run('estado')
    def interrupt(path,content):
        real(path,content)
        if path==current:raise Interrupted()
    class Interrupted(Exception):pass
    with patch.object(updater,'replace',interrupt):
        try:run('aplicar')
        except Interrupted:pass
        else:raise AssertionError()
    assert current.read_bytes()==data and 'Activa 1.6.1' in run('estado')
    rejects(lambda:run('aplicar'))
    run('volver')
    assert current.read_bytes()==original
    rejects(lambda:run('aplicar'))
    print('UPDATE OK · firma desde SELLO, sustitución, recuperación y reversión offline')
