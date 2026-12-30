"""Empaqueta la distribución revisada, sin claves ni datos del navegador."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import argparse
import hashlib
from instalar import CURRENT,verify,read

root=Path(__file__).resolve().parents[1]
files=['distribution/instalar.py','distribution/actualizar.py','distribution/LEEME.txt',
       'distribution/ACTUALIZACIONES.md','PADES_BATCH.md','CUSTODY.md','DYNAMIC_FIELDS.md',
       'SELLO_ESTUDIO.md','SEAL_EXPORT.md','FORENSICS.md','INVENTORY.md','TRUST_DIRECTORY.md']

def package(dest):
    data=read(root/'web/dist/index.html')
    verify(data,CURRENT)
    entries={'SELLO_'+CURRENT+'.html':data}
    for src in files:
        entries[Path(src).name]=(root/src).read_bytes()
    with ZipFile(dest,'x') as z:
        for name,content in entries.items():
            info=ZipInfo(name)
            info.create_system=3
            info.external_attr=0o100644<<16
            z.writestr(info,content,compress_type=ZIP_DEFLATED,compresslevel=9)
    with ZipFile(dest) as z:
        if any(z.read(k)!=v for k,v in entries.items()):
            raise ValueError('La distribución no coincide con los originales.')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('destino',type=Path)
    dest=parser.parse_args().destino
    package(dest)
    print('SHA-256',hashlib.sha256(dest.read_bytes()).hexdigest())
