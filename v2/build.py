from brand.patch import clean
from archive import *
import shutil,subprocess,plistlib,re,sys
name='AIAPIModels Code 2.0'
old='T3 Code (Beta)'
app=Path('build')/(name+'.app')
dest=app/'Contents'
res=resources if windows else dest/'Resources'
icon=Path('assets/AppIcon.icns')
icons=Path('assets')
def run(*args):subprocess.run(args,check=True)
def sha(x):return hashlib.sha256(x).hexdigest()
if not windows and not dest.exists():
 shutil.copytree(src,dest,symlinks=True,ignore=shutil.ignore_patterns('server-compile-cache','app-update.yml','app.asar','_CodeSignature'))
 (res/'engine/bin').mkdir(parents=True)
 shutil.copy2('build/package/bin/opencode',res/'engine/bin/aim-opencode')
 shutil.copy2('models/opencode',res/'engine/bin/opencode')
 shutil.copy2('../OpenCode-LICENSE.txt',res/'OpenCode-LICENSE.txt')
 for file in ['LICENSE','TRADEMARK.md']:shutil.copy2(file,res/('Upstream-'+file))
 shutil.copy2(icon,res/'icon.icns')
 for helper in (dest/'Frameworks').glob('T3*.app'):
  helper.rename(helper.with_name(helper.name.replace(old,name)))
 for bundle in [dest]+list((dest/'Frameworks').glob('*.app/Contents')):
  plist=bundle/'Info.plist'
  data=plistlib.loads(plist.read_bytes())
  exe=bundle/'MacOS'/data['CFBundleExecutable']
  exe.rename(exe.with_name(exe.name.replace(old,name)))
  for k,v in list(data.items()):
   if isinstance(v,str):data[k]=v.replace(old,name).replace('T3 Code',name).replace('com.t3tools.t3code','com.aiapimodels.code.preview205')
  if bundle==dest:
   for key in ['CFBundleURLTypes','CFBundleDocumentTypes','ElectronTeamID']:data.pop(key,None)
   data.update(CFBundleShortVersionString='2.0.6',CFBundleVersion='20007',NSHumanReadableCopyright='AIAPIModels Code · Independent preview. Third-party notices in Resources.')
  plist.write_bytes(plistlib.dumps(data))
prefix='apps/desktop/dist-electron/'
if not server:
 folder=header
 for k in prefix.strip('/').split('/'):folder=folder['files'][k]
 header['files']['apps']['files']['desktop']['files']['prod-resources']['files'].pop('dmg',None)
 for item in map(Path, ['ui/'+s for s in ('aim-preload.cjs','boot.cjs','browser-login.mjs','catalog.cjs','login.html','login.js','logo.svg','orbits.js','preview.json','profile.cjs','relay.mjs')]):folder['files'][item.name]={'offset':'0','size':0}
def change(p,v):
 if p.startswith(prefix) and (Path('ui')/Path(p).name).is_file():return (Path('ui')/Path(p).name).read_bytes()
 x=read(v)
 if p=='package.json' and not server:
  data=json.loads(x)
  data.update(name='aiapimodels-code-preview',productName=name+" Preview 7",version='2.0.6',buildVersion='2.0.6',homepage='https://www.aiapimodels.com',author='AIAPIModels',description='Independent AIAPIModels desktop client')
  data.pop('t3codeWebAuthn',None)
  return json.dumps(data).encode()
 if not p.startswith('apps/') or '/node_modules/' in p:return x
 if p.endswith('/ownerWindow-CWf0a_dJ.css'):
  return x+b'\n'+Path('brand/model-picker.css').read_bytes()
 if p.endswith('favicon.ico'):
  png=(icons/'icon_32x32.png').read_bytes()
  return struct.pack('<HHHBBBBHHII',0,1,1,32,32,0,0,1,32,len(png),22)+png
 if p.endswith('icon.icns'):return icon.read_bytes()
 if p.endswith('.png') and ('icon' in p or 't3-black' in p):
  size='16x16' if '16x16' in p else '32x32' if '32x32' in p else '512x512'
  return (icons/('icon_'+size+'.png')).read_bytes()
 if p.endswith(('.js','.cjs','.mjs','.html','.webmanifest')):
  if p.endswith('/PierreEntryIcon-DWjsIoyw.js'):
   target=b'function UU(e,t){return kpe('
   assert x.count(target)==1
   x=x.replace(target,b'function UU(e,t){if(e.slug?.startsWith("aim-"))return e.name;return kpe(')
  if p.endswith('/ProviderModelPicker-CWMxNtgp.js'):
   target=b'function An(e){return e.snapshot.subProviders'
   assert x.count(target)==1
   x=x.replace(target,b'function An(e){if(e.instanceId==="opencode"){const names=[...new Set(e.snapshot.models.map(m=>m.subProvider).filter(Boolean))];if(names.length)return [[e.instanceId,names.map(name=>({name}))]]}return e.snapshot.subProviders')
  if p.endswith('/main-Bg2NIYRp.js'):
   target=b'className:`@container`,children:[r,(0,Q.jsx)(`div`,{className:a,children:o})]'
   assert x.count(target)==1
   x=x.replace(target,target[:-1]+b',Q.jsx(AimAccountRow,{})]')+b'\n'+Path('account/widget.js').read_bytes()
  if p.endswith('/T3ConnectSidebarSignIn-D7lePL1t.js'):
   x=b'import{i as aimImport}from"./rolldown-runtime-9C0vUP4u.js";import{Uq as aimRuntime}from"./ownerWindow-yERPV0Qm.js";const Q=aimImport(aimRuntime(),1);'+Path('account/widget.js').read_bytes()+b'export{AimAccountRow as T3ConnectSidebarSignIn};export function T3ConnectSidebarAvatar(){return null}'
  if p==prefix+'preload.cjs':
   x+=b'\n'+Path('account/preload.txt').read_bytes()
  x=x.replace(b'electronApp.setName(`${environment.branding.baseName} ${environment.branding.stageLabel}`)',b'electronApp.setName("AIAPIModels Code 2.0 Preview 7")')
  if p==prefix+'preload.cjs':
   x=re.sub(rb'connectConfig: \{\s*"clerkPublishableKey": [^}]+\}',b'connectConfig: null',x)
   assert b'pk_live_' not in x
  x=clean(p,x)
  x=x.replace(b'T3 Code (Beta)' ,name.encode()).replace(b'T3 Code',name.encode()).replace(b'com.t3tools.t3code',b'com.aiapimodels.code.preview205')
  x=re.sub(rb'M33\.4509 93V47\.56H15\.5309[^"`\']{50,5000}',b'M2 35 17 4Q20 -1 23 4L38 35Q39 40 34 38L20 30 7 38Q1 40 2 35Z M20 13L13 27L20 22L27 27Z',x).replace(b'15.5309 37 94.3941 56.96',b'0 0 40 40')
  x=x.replace(b"isDevelopment ? getOrUndefined$1(config.userDataDirectoryOverride) : void 0",b"getOrUndefined$1(config.userDataDirectoryOverride)")
  x=x.replace(b"if (input.isDevelopment && input.userDataDirectoryOverride !== void 0)",b"if (input.userDataDirectoryOverride !== void 0)").replace(b"t3code-v2",b"aim-code-preview-v2")
  x=x.replace(b'electron.app.setAsDefaultProtocolClient(options.renderer.scheme);',b'void 0;')
 return x
# Strip dependency test fixtures, including mock tokens and connection strings.
if not windows or server:
 zod=header['files']['node_modules']['files']['zod']['files']
 zod.pop('src',None)
payload=bytearray()
for p,v in walk(header):
 x=change(p,v)
 v.update(offset=str(len(payload)),size=len(x),integrity=dict(algorithm='SHA256',hash=sha(x),blockSize=4194304,blocks=[sha(x[i:i+4194304]) for i in range(0,len(x),4194304)] or [sha(b'')]))
 payload.extend(x)
raw=json.dumps(header,separators=(',',':'),ensure_ascii=False).encode()
pad=raw+b'\0'*(-len(raw)%4)
f.close()
with (res/filename).open('wb') as out:
 out.write(struct.pack('<IIII',4,len(pad)+8,len(pad)+4,len(raw)));out.write(pad);out.write(payload)
if windows:
 if not server:
  exe=Path('build/win/T3 Code (Beta).exe')
  binary=exe.read_bytes()
  assert binary.count(expected.encode())==1
  exe.write_bytes(binary.replace(expected.encode(),sha(raw).encode()))
  exe.rename(exe.with_name(name+'.exe'))
  png=(icons/'icon_32x32.png').read_bytes()
  Path('build/icon.ico').write_bytes(struct.pack('<HHHBBBBHHII',0,1,1,32,32,0,0,1,32,len(png),22)+png)
  for file in ['LICENSE','TRADEMARK.md']:shutil.copy2(file,res/('Upstream-'+file))
  shutil.copy2('../OpenCode-LICENSE.txt',res/'OpenCode-LICENSE.txt')
  (res/'app-update.yml').unlink(missing_ok=True)
 sys.exit(0)
plist=dest/'Info.plist'
data=plistlib.loads(plist.read_bytes())
data['ElectronAsarIntegrity']['Resources/app.asar']['hash']=sha(raw)
plist.write_bytes(plistlib.dumps(data))
run('codesign','--force','--deep','--sign','-',app)
run('codesign','--verify','--deep','--strict',app)
