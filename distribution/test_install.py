from pathlib import Path
from tempfile import TemporaryDirectory
from instalar import CURRENT,install,verify
import sys
source=Path(__file__).resolve().parents[1]/'web/dist/index.html'
with TemporaryDirectory() as td:
    folder=Path(td)
    current=install(folder,source,CURRENT)
    assert install(folder,source,CURRENT)==current
    assert verify(current.read_bytes())==CURRENT
    bad=folder/'bad.html'
    bad.write_bytes(source.read_bytes()[:-1]+b'?')
    try:
        install(folder,bad,CURRENT)
    except ValueError:
        assert current.read_bytes()==source.read_bytes()
    else:
        raise AssertionError('Se aceptó una copia alterada')
    if len(sys.argv)>1:
        older=Path(sys.argv[1])
        install(folder,older,'beta4')
        assert verify(current.read_bytes())=='beta4'
        install(folder,source,CURRENT)
        install(folder,folder/'SELLO-beta4.html','beta4')
        assert current.read_bytes()==older.read_bytes()
        print('Reversión a beta4 OK')
    current.write_bytes(b'otro archivo')
    try:
        install(folder,source,CURRENT)
    except ValueError:
        assert current.read_bytes()==b'otro archivo'
    else:
        raise AssertionError('Se sustituyó un archivo desconocido')
    print('Instalación, repetición, alteración y protección de destino OK')
