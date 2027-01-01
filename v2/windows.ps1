$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
New-Item -Type Directory build
curl.exe -fsSL --retry 3 https://github.com/pingdotgg/t3code/releases/download/v0.1.18/T3-Code-0.1.18-x64.exe -o build/base.exe
if ((Get-FileHash build/base.exe).Hash -ne 'e1081e9bf16df07e0db2b3bd590081a57af90f6439c8d815442aaf3059ef9397') { throw 'Wrong base' }
7z x build/base.exe '-oauxiliary' '-ir!app-64.7z' -y | Out-Null
$archive = (Get-ChildItem auxiliary -Recurse -Filter app-64.7z).FullName
7z x $archive -obuild/win -y | Out-Null
function Get-Package($name,$version,$hash) {
  curl.exe -fsSL --retry 3 "https://registry.npmjs.org/$name/-/$name-$version.tgz" -o build/pkg.tgz
  $digest = [Convert]::ToBase64String([Security.Cryptography.SHA512]::HashData([IO.File]::ReadAllBytes((Resolve-Path build/pkg.tgz).Path)))
  if ($digest -cne $hash) { throw "Wrong $name" }
  tar -xzf build/pkg.tgz -C build
}
Get-Package opencode-windows-x64 1.19.6 'qCh34hNhX4yaNmOfXZXjxbai5Y/HXgTgWKaTk/5TfDEAs+0QWr9OFiebJU/J3tvZnCLktjsEMAXJsoYwKI2mxg=='
New-Item -ItemType Directory -Force build/win/resources/engine/bin
Copy-Item build/package/bin/opencode.exe build/win/resources/engine/bin/
Get-Package rcedit 4.0.1 'bZdaQi34krFWhrDn+O53ccBDw0MkAT2Vhu75SqhtvhQu4OPyFM4RoVheyYiVQYdjhUi6EJMVWQ0tR6bCIYVkUg=='
python build.py --windows
python build.py --windows --server
$exe = 'AIAPIModels Code 2.0.exe'
& build/package/bin/rcedit-x64.exe "build/win/$exe" --set-icon build/icon.ico --set-version-string ProductName 'AIAPIModels Code' --set-version-string FileDescription 'AIAPIModels Code' --set-version-string CompanyName AIAPIModels --set-product-version 2.0.6 --set-file-version 2.0.6
& "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe" /Qp windows.iss
$setup = (Get-ChildItem build/AIAPIModels-*.exe).FullName
$install = Start-Process $setup -ArgumentList '/VERYSILENT','/NORESTART','/SUPPRESSMSGBOXES' -PassThru -Wait
if ($install.ExitCode) { throw 'Install failed' }
$dir = "$env:LOCALAPPDATA\Programs\AIAPIModels Code"
& "$dir\resources\engine\bin\opencode.exe" --version
$proc = Start-Process "$dir\$exe" -PassThru
Start-Sleep 12
$proc.Refresh()
if ($proc.HasExited -or !$proc.MainWindowHandle.ToInt64()) { throw 'No login window' }
Write-Host $proc.MainWindowTitle
$proc.CloseMainWindow()
