[Setup]
AppId=AIAPIModels.Code.Preview
AppName=AIAPIModels Code
AppVersion=2.0.6
AppPublisher=AIAPIModels
DefaultDirName={localappdata}\Programs\AIAPIModels Code
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
SetupIconFile=build\icon.ico
UninstallDisplayIcon={app}\AIAPIModels Code 2.0.exe
OutputDir=build
OutputBaseFilename=AIAPIModels-Code-2.0.6-preview-x64
Compression=lzma2/fast
SolidCompression=yes
DisableProgramGroupPage=yes
[Files]
Source: "build\win\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{autoprograms}\AIAPIModels Code"; Filename: "{app}\AIAPIModels Code 2.0.exe"
Name: "{autodesktop}\AIAPIModels Code"; Filename: "{app}\AIAPIModels Code 2.0.exe"
[Run]
Filename: "{app}\AIAPIModels Code 2.0.exe"; Description: "Launch AIAPIModels Code"; Flags: nowait postinstall skipifsilent
