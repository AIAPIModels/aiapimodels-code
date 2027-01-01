import struct,json,hashlib,pathlib
from pathlib import Path
src=Path('build/base.app/Contents')
import sys
windows = '--windows' in sys.argv
server = windows and '--server' in sys.argv
filename = 'server.asar' if server else 'app.asar'
resources = Path('build/win/resources') if windows else src/'Resources'
f=open(resources/filename,'rb')
a,b,c,d=struct.unpack('<IIII',f.read(16))
raw=f.read(d)
expected = '3483021d200a7bc3077215c9d6555301737eadfc9f0ce710cc490811d2f67d22'
if windows:
 expected = ('d49c39a9e00db3ac97f567eab2f1b1e252279e09dad674f14b28f6b0d23315fd' if server else
             '42a575044cba4e02eb8a895edef53e8468a44b7b49ca94815f110ab2892ac156')
if hashlib.sha256(raw).hexdigest() != expected:
 raise ValueError('Unexpected upstream archive')
header=json.loads(raw)
def walk(h,p=''):
 for k,v in h['files'].items():
  if 'files' in v:yield from walk(v,p+k+'/')
  elif 'offset' in v:yield p+k,v
def read(v):
 f.seek(8+b+int(v['offset']))
 return f.read(v['size'])
