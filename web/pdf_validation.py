import subprocess
from pyhanko.pdf_utils.reader import PdfFileReader
from pyhanko.sign.validation import validate_pdf_signature
from pyhanko_certvalidator import ValidationContext
from asn1crypto.x509 import Certificate

def independent(path,n,root):
 with path.open('rb') as stream:
  signatures=PdfFileReader(stream).embedded_signatures
  assert len(signatures)==n
  for sig in signatures:
   assert sig.sig_object['/SubFilter']=='/ETSI.CAdES.detached'
   assert '/M' in sig.sig_object
   attrs=[a['type'].native for a in sig.signer_info['signed_attrs']]
   assert 'signing_certificate_v2' in attrs and 'signing_time' not in attrs
   status=validate_pdf_signature(sig,signer_validation_context=ValidationContext(trust_roots=[root],allow_fetching=False))
   print(status.summary())
   assert status.bottom_line and status.intact and status.valid and status.trusted
  assert status.coverage.name=='ENTIRE_FILE'
 out=subprocess.run(['pdfsig','-nocert',path],capture_output=True,check=True).stdout
 assert out.count(b'Signature is Valid')==n
 print('pdfsig',n)

