param([switch]$Once)
# Resident watcher: follows the Windows media session and keeps the
# "widget" branch of the profile repository up to date.
# Started at logon by Task Scheduler through run-hidden.vbs.
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$widget = 'E:\Coding\shidot3m-widget'
$log = Join-Path $env:TEMP 'shidot3m-watch.log'
$pollSeconds = 10
$refreshHours = 6

function Log([string]$m) { "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $m" | Out-File -FilePath $log -Append -Encoding utf8 }

$other = Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match 'watch\.ps1' -and ((Get-Date) - $_.CreationDate).TotalSeconds -gt 30 }
if ($other) { Log 'another watcher is running, exiting'; exit 0 }

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]
function Await($op, $type) {
  $asTask = $asTaskGeneric.MakeGenericMethod($type)
  $netTask = $asTask.Invoke($null, @($op))
  $netTask.Wait(-1) | Out-Null
  $netTask.Result
}
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]

function Get-Track {
  $manager = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  $session = $manager.GetCurrentSession()
  if (-not $session) { return $null }
  $playback = $session.GetPlaybackInfo()
  if ("$($playback.PlaybackStatus)" -ne 'Playing') { return $null }
  $props = Await ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
  if (-not $props.Title) { return $null }
  return [pscustomobject]@{ title = $props.Title; artist = $props.Artist }
}

function Stamp {
  if (-not $env:GH_TOKEN) { return }
  $api = 'https://api.github.com/repos/shidot3m/shidot3m/contents/README.md'
  $headers = @{ Authorization = "Bearer $env:GH_TOKEN"; 'User-Agent' = 'shidot3m-profile'; Accept = 'application/vnd.github+json' }
  for ($try = 1; $try -le 3; $try++) {
    try {
      $meta = Invoke-RestMethod -Uri $api -Headers $headers
      if (-not $meta.content) { Log "readme stamp: empty response, retry $try"; Start-Sleep -Seconds 3; continue }
      $content = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($meta.content -replace '\s','')))
      $stamp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
      $updated = [regex]::Replace($content, '(cover|mobile)\.svg(\?v=[0-9a-z]+)?', '$1.svg?v=' + $stamp)
      if ($updated -eq $content) { return }
      $body = @{
        message = "Stamp widget $stamp [skip ci]"
        content = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($updated))
        sha = $meta.sha
      } | ConvertTo-Json
      Invoke-RestMethod -Method Put -Uri $api -Headers $headers -Body $body -ContentType 'application/json' | Out-Null
      Log "readme stamped: $stamp"
      return
    } catch { Log ('readme stamp error: ' + $_.Exception.Message) }
    Start-Sleep -Seconds 3
  }
  Log 'readme stamp failed'
}

function Publish($track, [bool]$refresh) {
  if (-not (Test-Path (Join-Path $widget '.git'))) { Log "widget worktree missing: $widget"; return $false }
  git -C $widget fetch origin main *>> $log
  if ($LASTEXITCODE -ne 0) { Log 'fetch failed'; return $false }
  git -C $widget reset --hard origin/main *>> $log
  if ($LASTEXITCODE -ne 0) { Log 'reset failed'; return $false }

  Push-Location $widget
  try {
    if ($track) { node profile/set-track.mjs $track.title $track.artist *>> $log }
    else { node profile/set-track.mjs *>> $log }
    if ($refresh) {
      node profile/build.mjs --refresh *>> $log
      if ($LASTEXITCODE -ne 0) { Log 'refresh failed, rebuilding with cached data'; node profile/build.mjs *>> $log }
    } else { node profile/build.mjs *>> $log }
    if ($LASTEXITCODE -ne 0) { Log 'build failed'; return $false }
    $changed = git status --porcelain -- profile/cover.svg profile/mobile.svg profile/state.json
    if (-not $changed) { Log 'no widget changes'; return $true }
    git add -- profile/cover.svg profile/mobile.svg profile/state.json *>> $log
    git commit -m ("Widget " + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')) *>> $log
    git push --force origin widget *>> $log
    if ($LASTEXITCODE -ne 0) { Log 'push failed'; return $false }
    $what = if ($track) { "$($track.artist) - $($track.title)" } else { 'idle' }
    Log "published: $what"
    Stamp
    return $true
  } finally { Pop-Location }
}

$gh = Get-Command gh -ErrorAction SilentlyContinue
if ($gh) { $env:GH_TOKEN = (& gh auth token) }
$lastKey = $null
$lastRefresh = [datetime]::MinValue
$lastRefreshTry = [datetime]::MinValue
$first = $true
Log 'watcher started'
while ($true) {
  try {
    $track = Get-Track
    $key = if ($track) { "$($track.artist)|$($track.title)" } else { '' }
    $refresh = ((Get-Date) - $lastRefresh).TotalHours -ge $refreshHours -and ((Get-Date) - $lastRefreshTry).TotalMinutes -ge 5
    if ($refresh) { $lastRefreshTry = Get-Date }
    if ($first -or $key -ne $lastKey -or $refresh) {
      if (Publish $track $refresh) {
        $lastKey = $key
        if ($refresh) { $lastRefresh = Get-Date }
        $first = $false
      }
    }
  } catch {
    Log ('error: ' + $_.Exception.Message)
  }
  if ($Once) { break }
  Start-Sleep -Seconds $pollSeconds
}
