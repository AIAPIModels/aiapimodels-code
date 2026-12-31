import struct,json,hashlib,pathlib
from pathlib import Path
src=Path('build/base.app/Contents')
f=open(src/'Resources/app.asar','rb')
a,b,c,d=struct.unpack('<IIII',f.read(16))
raw=f.read(d)
if hashlib.sha256(raw).hexdigest() != '3483021d200a7bc3077215c9d6555301737eadfc9f0ce710cc490811d2f67d22':
 raise ValueError('Unexpected upstream archive')
header=json.loads(raw)
def walk(h,p=''):
 for k,v in h['files'].items():
  if 'files' in v:yield from walk(v,p+k+'/')
  elif 'offset' in v:yield p+k,v
def read(v):
 f.seek(8+b+int(v['offset']))
 return f.read(v['size'])
