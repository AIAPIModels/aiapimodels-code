import json,struct,subprocess,sys,pathlib
app=pathlib.Path('build/AIAPIModels Code 2.0.app/Contents/Resources')
f=open(app/'app.asar','rb')
_,b,_,size=struct.unpack('<IIII',f.read(16))
h=json.loads(f.read(size))
def read(path):
 v=h
 for key in path.split('/'):v=v['files'][key]
 f.seek(8+b+int(v['offset']))
 return f.read(v['size']).decode()
desktop='apps/desktop/dist-electron/'
web='apps/server/dist/client/assets/'
assert not (app/'app-update.yml').exists()
assert json.loads(read('package.json'))['version']=='2.0.6'
assert 'T3' not in read(desktop+'login.html')
if '--final' in sys.argv:assert 'capturePage' not in read(desktop+'boot.cjs')
picker=read(web+'ProviderModelPicker-CWMxNtgp.js')
css=read(web+'ownerWindow-CWf0a_dJ.css')
assert 'aim-picker flex' in picker and 'aim-model-name' in picker
assert ':has(.aim-picker)' in css and '.aim-model-name' in css
subprocess.run(['node','--input-type=module','--check'],input=picker,text=True,check=True)
s=read(desktop+'main.cjs')
for key in ['desktop.updates.startPollers','desktop.updates.runUpdaterCheck','desktop.updates.checkForUpdates','electronUpdater.checkForUpdates(manualInstall)','updates.check("startup-recovery")','pingdotgg/t3code/releases','T3 Connect','T3 Code']:
 assert key not in s,key
assert not __import__('re').search(r'pk_live_[A-Za-z0-9]{12,}', s)
assert 'model-manifest.json`).pipe' not in read('apps/server/dist/claudePreparedCompaction-Bjcz7aNr.mjs')
for path in [desktop+'main.cjs',desktop+'boot.cjs',web+'SettingsPanels-uGbboyGu.js',web+'main-Bg2NIYRp.js',web+'ownerWindow-yERPV0Qm.js',web+'zh-OPuHawoA.js','apps/server/dist/claudePreparedCompaction-Bjcz7aNr.mjs']:
 s=read(path)
 if path.startswith(web):
  for key in ['T3 Connect','T3 Code','T3 Chat','https://relay.t3.codes','`0.1.18`']:assert key not in s,(path,key)
 subprocess.run(['node','--input-type='+('commonjs' if path.endswith('.cjs') else 'module'),'--check'],input=s,text=True,check=True)
print('Desktop updater, branding, cloud configuration and syntax checks passed')
