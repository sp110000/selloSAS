"""PKI efímera exclusivamente para pruebas. Solo se escriben claves cifradas."""
from cryptography import x509
from cryptography.hazmat.primitives import hashes,serialization as ser
from cryptography.hazmat.primitives.asymmetric import rsa,ec
from cryptography.hazmat.primitives.serialization.pkcs12 import serialize_key_and_certificates
from datetime import datetime,timedelta,timezone
from pathlib import Path
import secrets,sys
def generate(path):
    now=datetime.now(timezone.utc)
    def cert(name,key,ca=None,expired=False):
        dn=x509.Name([x509.NameAttribute(x509.NameOID.COMMON_NAME,name)])
        return (x509.CertificateBuilder().subject_name(dn).issuer_name(ca[0].subject if ca else dn)
          .public_key(key.public_key()).serial_number(x509.random_serial_number()).not_valid_before(now-timedelta(days=2))
          .not_valid_after(now+timedelta(days=-1 if expired else 8))
          .add_extension(x509.BasicConstraints(ca=ca is None,path_length=None),True)
          .add_extension(x509.KeyUsage(True,ca is not None,False,False,False,ca is None,ca is None,False,False),True)
          .add_extension(x509.SubjectKeyIdentifier.from_public_key(key.public_key()),False)
          .sign(ca[1] if ca else key,hashes.SHA256()))
    pwd=secrets.token_urlsafe(18)
    new=lambda:rsa.generate_private_key(65537,2048)
    for name in ('other','root'):
        k=new(); root=cert('CA de prueba '+name,k)
        (path/(name+'.cer')).write_bytes(root.public_bytes(ser.Encoding.DER))
    for name in ('rsa','ec','expired'):
        key=ec.generate_private_key(ec.SECP256R1()) if name=='ec' else new()
        c=cert('Firma de prueba '+name,key,(root,k),name=='expired')
        (path/(name+'.p12')).write_bytes(serialize_key_and_certificates(name.encode(),key,c,[root],ser.BestAvailableEncryption(pwd.encode())))
    data=b'%PDF-1.7\n'
    offsets=[]
    for i,obj in enumerate([b'<< /Type /Catalog /Pages 2 0 R >>',b'<< /Type /Pages /Count 1 /Kids [3 0 R] >>',b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << >> /Contents 4 0 R >>',b'<< /Length 20 >>\nstream\n10 10 50 50 re f   \nendstream'],1):
        offsets.append(len(data));data+=str(i).encode()+b' 0 obj\n'+obj+b'\nendobj\n'
    pos=len(data)
    data+=b'xref\n0 5\n0000000000 65535 f \n'+b''.join(f'{x:010} 00000 n \n'.encode() for x in offsets)
    (path/'base.pdf').write_bytes(data+f'trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n{pos}\n%%EOF\n'.encode())
    return pwd
if __name__=='__main__':print(generate(Path(sys.argv[1])))
