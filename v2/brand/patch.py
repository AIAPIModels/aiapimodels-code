from pathlib import Path
import re
def once(s,a,b):
 assert s.count(a)==1,(a,s.count(a))
 return s.replace(a,b)
def section(s,start,end,body):
 a=s.index(start)
 b=s.index(end,a+len(start))
 return s[:a]+body+s[b:]
def clean(p,raw):
 if not p.endswith(('.js','.cjs','.mjs','.html','.webmanifest')):return raw
 s=raw.decode()
 if p.endswith('/ProviderModelPicker-CWMxNtgp.js'):
  s=once(s,'flex max-h-(--available-height) max-w-(--available-width) flex-col','aim-picker flex max-h-(--available-height) max-w-(--available-width) flex-col')
  s=once(s,'i=`min-w-0 truncate text-sm font-normal leading-snug`','i=`aim-model-name text-sm font-normal`')
  # Each AIAPIModels entry already sits under its family heading.
  s=once(s,'x=e.subProvider?', 'x=e.subProvider&&!e.slug?.startsWith("aim-")?')
 if '/client/assets/' in p or p.endswith('/package-DD9qtke8.mjs'):
  s=s.replace('`0.1.18`','`2.0.6`')
  s=re.sub(r'(VITE_(?:CLERK_PUBLISHABLE_KEY|CLERK_JWT_TEMPLATE|T3CODE_RELAY_URL):)`[^`]*`',r'\1``',s)
  if p.endswith('/ownerWindow-yERPV0Qm.js'):
   s=section(s,'function Zon(){','var Qon=null','function Zon(){return {clerkPublishableKey:null,clerkJwtTemplate:null,relayUrl:null}}function dK(){return {...Zon(),relayTracing:{tracesUrl:null,tracesDataset:null,tracesToken:null}}}')
 if p.endswith('/claudePreparedCompaction-Bjcz7aNr.mjs'):
  s=section(s,'m=E(`ModelManifest.refresh`)',',h=f.withPermits(1)(m())','m=E(`ModelManifest.refresh`)(function*(){yield*p;return l})')
 if p.endswith('/dist-electron/main.cjs'):
  s=s.replace('var version = "0.1.18";','var version = "2.0.6";')
  s=re.sub(r'resolveDesktopClerkFrontendApiHostname\("pk_live_[^"]+"\)','undefined',s)
  s=once(s,'try: () => createDesktopClerkBridge(path.resolve(environment.stateDir, "clerk"), environment.isDevelopment),','try: () => ({cleanup(){}}),')

  # Replace the updater lifecycle, keeping a disabled state for existing IPC clients.
  pos=s.index('return DesktopUpdates.of({')
  s=s[:pos]+section(s[pos:],'configure: gen(function* () {','download: gen(function* () {','''configure: gen(function* () {
   yield* set$2(desktopState.canInstallUpdates,false);
   yield* setState(yield* baseUpdateState((yield* desktopSettings.get).updateChannel,some("此版本不提供自动更新。")));
  }),
  setChannel: () => get$5(updateStateRef),
  check: () => get$5(updateStateRef).pipe(map$4(state=>({checked:false,state}))),
  ''')
  s=section(s,'const pollForUpdates = fn(','const handleUpdateAvailable =','')
  s=section(s,'const runUpdaterCheck = fn(','const failDownload = fn(', '')

  s=once(s,'if (!(yield* getAndSet(checkedRef, true))) yield* updates.check("startup-recovery").pipe(forkScoped);','')
  s=once(s,'yield* electronShell.openExternal(RELEASES_URL);','')
  s=s.replace('https://github.com/pingdotgg/t3code/releases','https://www.aiapimodels.com')
  s=once(s,'const installCli = (yield* DesktopCliCommand).installOnFirstLaunch;', 'const installCli = sync(()=>{});')
  s=once(s,'const install = gen(function* () {\n\tconst environment = yield* DesktopEnvironment;\n\tif (!environment.isPackaged) return none$2();','const install = gen(function* () {return none$2();\n\tconst environment = yield* DesktopEnvironment;')
  s=once(s,'yield* electronMenu.setApplicationMenu(template);','''for(const menu of template)if(Array.isArray(menu.submenu))menu.submenu=menu.submenu.filter(item=>item.click!==checkForUpdatesClick);
  yield* electronMenu.setApplicationMenu(template.filter(menu=>menu.role!=="help"||menu.submenu?.length));''')
  s=s.replace('disabledByEnv: config.disableAutoUpdate','disabledByEnv: true')
  s=s.replace('electronApp.setName(`'+'${environment.branding.baseName} ${environment.branding.stageLabel}`)','electronApp.setName("AIAPIModels Code 2.0 Preview 7")')
 if p.endswith('/SettingsPanels-uGbboyGu.js'):
  s=section(s,'function us(){','export{va as a,','''function us(){return (0,$.jsxs)(zt,{children:[
   (0,$.jsxs)(Lt,{id:"about",title:"AIAPIModels Code",children:[
    (0,$.jsx)(Q,{id:"app-version",title:"AIAPIModels Code 2.0.6",description:"macOS · Apple Silicon",control:(0,$.jsx)(De,{size:"sm",variant:"outline",onClick:()=>window.desktopBridge.openExternal("https://www.aiapimodels.com"),children:"访问官网 ↗"})}),
    (0,$.jsx)(Q,{id:"github",title:"GitHub",description:"AIAPIModels/aiapimodels-code",control:(0,$.jsx)(De,{size:"sm",variant:"outline",onClick:()=>window.desktopBridge.openExternal("https://github.com/AIAPIModels/aiapimodels-code"),children:"查看源码 ↗"})}),
    (0,$.jsx)(Q,{id:"open-source-licenses",title:"开源许可",description:"第三方组件的版权与许可声明",control:(0,$.jsx)(De,{render:(0,$.jsx)(en,{to:"/settings/open-source-licenses"}),size:"sm",variant:"outline",children:"查看许可"})})
   ]})]})}''')
  s=once(s,'k=pe?(0,$.jsx)(Q,{...r(`host-request-notifications`)','k=false?(0,$.jsx)(Q,{...r(`host-request-notifications`)')
  s=s.replace('H=pe&&!g.hostRequestNotificationsEnabled','H=false&&!g.hostRequestNotificationsEnabled')
  s=once(s,'id:`updates`,title:f,children:[ee,P]','id:`updates`,title:`会话恢复`,children:[P]')
  s=once(s,'title:W,children:[ce,X]','title:W,children:[X]')
 if p.endswith('/main-Bg2NIYRp.js'):
  s=section(s,'function mX(e){','function hX(e){','''function mX(){return Q.jsxs("span",{className:"inline-flex min-w-0 items-center gap-1.5 text-sm font-medium",children:[Q.jsx(wE,{"aria-hidden":true,style:{width:16,height:16,color:"#00bc8c",flexShrink:0}}),Q.jsx("span",{className:"truncate",children:"AIAPIModels Code"})]})}''')
  s=section(s,'(0,Q.jsx)(hX,{icon:(0,Q.jsxs)(Q.Fragment,{children:[(0,Q.jsx)(e2,{}),l?',']}),e[23]=r,e[24]=D','null')
  s=once(s,'A=(0,Q.jsx)(Mhe,{})','A=null')
  s=once(s,'children:[(0,Q.jsx)(mpe,{}),(0,Q.jsx)(Dhe,{})]','children:[]')
  s=once(s,'function H2e(e){return CZ.filter(t=>','function H2e(e){return CZ.filter(t=>!["host-request-notifications","agent-feedback","provider-update-checks","provider-auto-update","update-track","cli-command","mobile-app","welcome-page","privacy-policy","t3-connect","connect-device-approval","guest-links"].includes(t.id)&&')
  s=s.replace('about check for updates download install upgrade release','AIAPIModels Code')
  s=s.replace('children:[F,U,se,ue]','children:[U,se,ue]')
  s=s.replace('title:q(`T3 Connect`)','title:q(`Remote access`)')
 if '/client/' in p or p.endswith('/dist-electron/main.cjs'):
  for old,new in [('T3 Connect','远程连接'),('T3 Chat','云端聊天'),('T3 Tools','上游项目'),('T3 team','upstream team'),('T3 团队','上游团队'),('T3 feedback','agent feedback'),('T3 tools','agent tools'),('T3 home','app home'),('T3 process','App process'),('T3 system footprint','App resource usage'),('T3 threads','app threads'),('T3 进程','应用进程'),('T3 系统占用','应用系统占用'),('T3 Grove','Grove'),('T3 Ocean','Ocean'),('T3 Wrapped','年度回顾'),('T3 Code','AIAPIModels Code')]:
   s=s.replace(old,new)
  s=s.replace('`T3`','`AIAPIModels`')
  s=re.sub(r'T3 (?=[一-鿿])','应用',s)
  s=re.sub(r'\bT3 (?=thread|server|project|environment|client|desktop|home|tool|feedback|process|operation)','app ',s)
  s=s.replace('https://t3.codes/download?channel=nightly','https://www.aiapimodels.com').replace('https://t3.codes/download','https://www.aiapimodels.com')
  s=re.sub(r'`xaat-[0-9a-f-]+`','``',s)
 if p.endswith('/hasCloudPublicConfig-Be6ZCwIJ.mjs'):
  s=re.sub(r'readBuildTimeValue\(`[^`]*`\)', 'undefined', s)
 if p.endswith('/relayResponse-CGRrQtAg.mjs'):
  s=re.sub(r'sa\(`[^`]*`\)', 'undefined', s)
 return s.encode()
