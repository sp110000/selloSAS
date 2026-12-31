"""Instalador offline de la edición de prueba. Python 3.9 o superior."""
import argparse
import hashlib
import os
from pathlib import Path
import tempfile

CURRENT = '1.7.2'
HASHES = {
    '1.7.2':'31d9b3d749f3a213d45b930e93cd6b0b65ce86571a727ab7db3d7915bd131586',
    '1.7.1':'cebc0ffd5c0c5ad8615b49580454f6791fb26b84bf442be4a09a6365e2ffbd79',
    '1.7.0':'8619ce621523cac4658b9713d5a4d1fbb3a8f8b0508caa5acf6233724c206252',
    '1.6.3':'fd19b3496245c77a3afc7f7d6338ddd86adc1490ff0feb4a82f327d5b29412f5',
    '1.6.2':'eec7a9b31d999be3e1f1e21494cfdc73a69cc31316159898a368227738f18e9c',
    '1.6.1':'e44f18d71bb5a2334a12ab2b17d7a0055b7dd83563e363946e29df6d97d23709',
    '1.6.0':'ccd0f52cb5d6d37638753a1fae0bf411e3aaeb9bb7c0e3362d43ac6dd679bc69',
    'beta3':'3c88f36d75a3c314b2fb1e46f8873689e888a458d8494f19b95c52b279597891',
    'beta4':'c2de41c743db084e3d8c55438724bb0e646ae97af98a0b8b8e526b3ef400f620',
    'beta5':'814377f73e8fbe5729f507399621eeabcef13bb1b7ceb73e3e5348e5f703957c',
}

def verify(data, expected=None):
    digest=hashlib.sha256(data).hexdigest()
    version=next((v for v,h in HASHES.items() if h==digest),None)
    if not version or (expected and expected!=version):
        raise ValueError('Huella no reconocida. Se conserva la instalación actual.')
    return version

def read(path):
    if path.is_symlink() or not path.is_file() or path.stat().st_size>16*1024*1024:
        raise ValueError('Se esperaba un archivo local de SELLO de hasta 16 MiB.')
    return path.read_bytes()

def replace(path,data):
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as file:
        tmp=Path(file.name)
    try:
        with tmp.open('wb') as file:
            file.write(data)
            file.flush()
            os.fsync(file.fileno())
        if read(tmp)!=data:
            raise ValueError('No se pudo verificar la copia temporal.')
        os.replace(tmp,path)
    finally:
        tmp.unlink(missing_ok=True)

def install(folder,source,version):
    if folder.is_symlink():
        raise ValueError('Usa un directorio real.')
    data=read(source)
    verify(data,version)
    folder.mkdir(mode=0o700,parents=True,exist_ok=True)
    if (folder/'.sello-updates'/'state.json').exists():
        raise ValueError('Actualizaciones autenticadas activas. Usa actualizar.py.')
    active=folder/'SELLO.html'
    if active.is_symlink():
        raise ValueError('No se reemplazan enlaces.')
    if active.exists():
        old=read(active)
        previous=verify(old)
        if previous==version:
            return active
        backup=folder/('SELLO-'+previous+'.html')
        if backup.exists() or backup.is_symlink():
            verify(read(backup),previous)
        else:
            replace(backup,old)
    replace(active,data)
    return active

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--carpeta',type=Path,default=Path.home()/'SELLO-Piloto')
    parser.add_argument('--volver',choices=HASHES)
    args=parser.parse_args()
    source=(args.carpeta/('SELLO-'+args.volver+'.html') if args.volver
            else Path(__file__).with_name('SELLO_'+CURRENT+'.html'))
    try:
        print('Abre en el navegador',install(args.carpeta,source,args.volver or CURRENT))
    except (ValueError,OSError) as e:
        parser.error(str(e))

if __name__=='__main__':
    main()
