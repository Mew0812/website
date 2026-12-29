param([ValidateSet('block','model','video')]$Kind,[string]$Out)
$ErrorActionPreference='Stop'
$dir=(Resolve-Path $Out).Path
$src=(@{model='C:\GameDev\ModelStudio';block='..\MyBlock\src';video='..\MyVideo\src'})[$Kind]
$code=Join-Path $dir 'source'
New-Item -ItemType Directory $code | Out-Null
Copy-Item "$src\*.cs","$src\*.xaml","$PSScriptRoot\Snap.cs","$PSScriptRoot\$Kind.cs" $code
function Rewrite-View($file,$pattern,$replacement){
 $path=Join-Path $code $file
 $s=Get-Content $path -Raw -Encoding UTF8
 if($s -cnotmatch $pattern){throw "Source changed: $file"}
 Set-Content $path ($s -creplace $pattern,$replacement) -Encoding UTF8
}
if($Kind -eq 'block'){
 Rewrite-View 'Model.cs' 'Environment.GetFolderPath\(Environment.SpecialFolder.LocalApplicationData\)' 'Directory.GetCurrentDirectory()'
 Rewrite-View 'MainWindow.cs' 'RestoreBoundsSetting\(\);' ''
 Rewrite-View 'MainWindow.cs' 'PaintTheme\(\);' 'Theme.Apply(this,false);'
 Rewrite-View 'MainWindow.cs' '(?s)tray = new Forms.NotifyIcon.*?StartQuickBlock\(\);\s*Refresh\(\);' ''
 Rewrite-View 'AppWindow.cs' '(?s)tabs.SelectionChanged \+= .*?return tabs;' 'return tabs;'
 $framework="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
 $refs='System.Web.Extensions','System.Windows.Forms','System.Drawing','System.Xaml','Microsoft.CSharp','System.ServiceProcess','System.Management'|ForEach-Object{"/reference:$_.dll"}
 $refs+= 'WindowsBase','PresentationCore','PresentationFramework','UIAutomationClient','UIAutomationTypes'|ForEach-Object{"/reference:$framework\WPF\$_.dll"}
 & "$framework\csc.exe" /nologo /warn:0 /codepage:65001 /main:BlockStudio.MainWindow "/out:$dir\demo.exe" "/resource:$code\Theme.xaml,Theme.xaml" @refs "$code\*.cs"
 $exe="$dir\demo.exe"
}else{
 $sdk='C:\GameDev\ModelStudio\.sdk\dotnet.exe'
 $env:DOTNET_CLI_TELEMETRY_OPTOUT='1'
 $env:DOTNET_CLI_WORKLOAD_UPDATE_NOTIFY_DISABLE='1'
 Copy-Item "$src\*.csproj","$src\app.manifest" $code
 if($Kind -eq 'video'){
  $env:NUGET_PACKAGES=Join-Path $HOME 'AppData/Local/MyVideoBuild/.tools/packages'
  foreach($folder in 'Assets','Library','Mobile','Views','ViewModels','Infrastructure','Streaming','Playback'){Copy-Item "$src\$folder" $code -Recurse}
  Rewrite-View 'VideoStudio.csproj' 'VideoStudio.Streaming.Entry' 'VideoStudio.Views.LibraryWindow'
  Rewrite-View 'VideoStudio.csproj' '<VlcWindowsX64Enabled>true' '<VlcWindowsX64Enabled>false'
  $name='VideoStudio'
 }else{
  $env:NUGET_PACKAGES=Join-Path $HOME '.nuget/packages'
  Copy-Item "$src\ModelStudio.ico","$src\rates.json" $code
  Rewrite-View 'ModelStudio.csproj' '<OutputType>WinExe' '<StartupObject>Shell</StartupObject><OutputType>Exe'
  Rewrite-View 'Views.cs' 'j.Output==""\?D\.D\(5\):j.Output' 'j.Output==""?"Demo/Models":j.Output'
  Rewrite-View 'Shell.cs' 'if\(w==125&&h==100\)' 'if(w==125&&h==100&&img.IsLoaded)'
  Rewrite-View 'Core.cs' 'public const string Legacy=.*?;' 'public static string Legacy=GetFullPath("empty");'
  $name='ModelStudio'
 }
 Set-Content "$code\NuGet.Config" '<configuration><packageSources><clear/></packageSources></configuration>'
 & $sdk build "$code\$name.csproj" -o "$dir\out" --nologo -v:q -p:NuGetAudit=false -p:UseAppHost=true -p:SelfContained=false
 $exe="$dir\out\$name.exe"
}
if($LASTEXITCODE){throw 'Build failed'}
Push-Location $dir
try {
$env:DOTNET_ROOT='C:\GameDev\ModelStudio\.sdk'
if($Kind -ne 'block'){& $sdk "$dir\out\$name.dll"}else{& $exe}
if($LASTEXITCODE){throw 'Capture failed'}
}finally{Pop-Location}
