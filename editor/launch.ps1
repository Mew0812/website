param([switch]$NoBrowser)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$url='http://127.0.0.1:4192/'
$mutex=New-Object System.Threading.Mutex($false,'Local\PlayfulStudioEditor4192')
function Test-PlayfulServer {
 try {
  $reply=Invoke-RestMethod -Uri ($url+'health') -TimeoutSec 2 -MaximumRedirection 0
  return $reply.name -eq 'Playful Studio Local Editor'
 }catch{return $false}
}
try {
 try {$held=$mutex.WaitOne(90000)} catch [System.Threading.AbandonedMutexException] {$held=$true}
 if(!$held){throw '前の起動処理を待っています。しばらくしてからやり直してください。'}
 if(!(Test-PlayfulServer)){
  if([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains 4192){throw '4192番ポートを別のアプリが使用しています。起動中のアプリを確認してください。'}
  $node="$env:ProgramFiles\nodejs\node.exe"
  if(!(Test-Path $node)){throw 'Node.js が見つかりません。Node.js 26 を確認してください。'}
  if(!(Test-Path "$root\node_modules\sharp")){throw '画像処理に必要なファイルが不足しています。Codexに依存関係の復元を依頼してください。'}
  $dir=New-Item -ItemType Directory -Force "$root\.studio.local"
  $p=Start-Process -FilePath $node -ArgumentList 'editor/server.mjs' -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput "$dir\startup.log" -RedirectStandardError "$dir\error.log"
  for($i=0;$i -lt 45;$i++){
   Start-Sleep -Milliseconds 450
   if(Test-PlayfulServer){break}
   if($p.HasExited){throw '編集環境の起動に失敗しました。保存フォルダの空き容量を確認し、Codex に .studio.local の error.log の確認を依頼してください。'}
  }
  if(!(Test-PlayfulServer)){throw '起動の確認ができません。少し待ってからショートカットを再度開いてください。'}
 }
 if(!$NoBrowser){Start-Process $url}
}catch{
 if($NoBrowser){throw}
 (New-Object -ComObject WScript.Shell).Popup($_.Exception.Message,0,'Playful Studio',16)
}finally{
 if($held){$mutex.ReleaseMutex()}
 $mutex.Dispose()
}
