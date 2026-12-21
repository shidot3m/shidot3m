param([switch]$Once)
# Resident watcher: follows the Windows media session and keeps the
# "widget" branch of the profile repository up to date.
# Started at logon by Task Scheduler through run-hidden.vbs.
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$repo = Split-Path -Parent $root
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

function Stamp([string]$revision) {
  if (-not $env:GH_TOKEN -or $revision -notmatch '^[0-9a-f]{40}$') { return $false }
  $api = 'https://api.github.com/repos/shidot3m/shidot3m/contents/README.md'
  $headers = @{ Authorization = "Bearer $env:GH_TOKEN"; 'User-Agent' = 'shidot3m-profile'; Accept = 'application/vnd.github+json' }
  for ($try = 1; $try -le 3; $try++) {
    try {
      $meta = Invoke-RestMethod -Uri $api -Headers $headers
      if (-not $meta.content) { Log "readme stamp: empty response, retry $try"; Start-Sleep -Seconds 3; continue }
      $content = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($meta.content -replace '\s','')))
      # Raw content caches can ignore a query string. Pin both images to the published tree.
      $prefix = 'https://raw.githubusercontent.com/shidot3m/shidot3m/'
      $pattern = [regex]::Escape($prefix) + '(?:widget|[0-9a-f]{40})/profile/(cover|mobile)\.svg(?:\?v=[0-9a-z]+)?'
      $updated = [regex]::Replace($content, $pattern, $prefix + $revision + '/profile/$1.svg')
      foreach ($image in 'cover', 'mobile') {
        if (-not $updated.Contains("$prefix$revision/profile/$image.svg")) { throw "Missing $image in profile README" }
      }
      if ($updated -eq $content) { return $true }
      $body = @{
        message = "Stamp widget $($revision.Substring(0, 10)) [skip ci]"
        content = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($updated))
        sha = $meta.sha
      } | ConvertTo-Json
      Invoke-RestMethod -Method Put -Uri $api -Headers $headers -Body $body -ContentType 'application/json' | Out-Null
      Log "readme stamped: $revision"
      return $true
    } catch { Log ('readme stamp error: ' + $_.Exception.Message) }
    Start-Sleep -Seconds 3
  }
  Log 'readme stamp failed'
  return $false
}

function Publish($track, [bool]$refresh) {
  $tmp = Join-Path $env:TEMP 'shidot3m-build'
  $tar = Join-Path $env:TEMP 'shidot3m-main.tar'
  try {
    git -C $repo fetch origin main *>> $log
    if ($LASTEXITCODE -ne 0) { Log 'fetch failed'; return $false }

    if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
    New-Item -ItemType Directory -Path $tmp | Out-Null
    git -C $repo archive -o $tar origin/main *>> $log
    if ($LASTEXITCODE -ne 0) { Log 'archive failed'; return $false }
    tar -xf $tar -C $tmp *>> $log
    if ($LASTEXITCODE -ne 0) { Log 'extract failed'; return $false }

    # Keep the last published activity: the owner token sees private
    # contributions, the CI token does not, so main can hold a lower count.
    $published = git -C $repo show origin/widget:profile/state.json 2>> $log
    if ($LASTEXITCODE -eq 0 -and $published) { [IO.File]::WriteAllLines("$tmp\profile\state.json", [string[]]$published) }

    Push-Location $tmp
    try {
      if ($track) { node profile/set-track.mjs $track.title $track.artist *>> $log }
      else { node profile/set-track.mjs *>> $log }
      if ($refresh) {
        node profile/build.mjs --refresh *>> $log
        if ($LASTEXITCODE -ne 0) { Log 'refresh failed, rebuilding with cached data'; node profile/build.mjs *>> $log }
      } else { node profile/build.mjs *>> $log }
      if ($LASTEXITCODE -ne 0) { Log 'build failed'; return $false }
    } finally { Pop-Location }

    $cover = git -C $repo hash-object -w "$tmp\profile\cover.svg"
    $mobile = git -C $repo hash-object -w "$tmp\profile\mobile.svg"
    $state = git -C $repo hash-object -w "$tmp\profile\state.json"
    if (-not $cover -or -not $mobile -or -not $state) { Log 'hash-object failed'; return $false }

    $index = Join-Path $env:TEMP 'shidot3m-widget.index'
    Remove-Item $index -Force -ErrorAction SilentlyContinue
    $oldIndex = $env:GIT_INDEX_FILE
    $env:GIT_INDEX_FILE = $index
    try {
      git -C $repo read-tree origin/main *>> $log
      if ($LASTEXITCODE -ne 0) { Log 'read-tree failed'; return $false }
      git -C $repo update-index --add --cacheinfo 100644 $cover profile/cover.svg *>> $log
      git -C $repo update-index --add --cacheinfo 100644 $mobile profile/mobile.svg *>> $log
      git -C $repo update-index --add --cacheinfo 100644 $state profile/state.json *>> $log
      $tree = git -C $repo write-tree
      if (-not $tree) { Log 'write-tree failed'; return $false }
      $parent = git -C $repo rev-parse origin/main
      $commit = git -C $repo commit-tree $tree -p $parent -m ("Widget " + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'))
      if (-not $commit) { Log 'commit-tree failed'; return $false }
      git -C $repo push --force origin "$($commit):widget" *>> $log
      if ($LASTEXITCODE -ne 0) { Log 'push failed'; return $false }
    } finally {
      if ($oldIndex) { $env:GIT_INDEX_FILE = $oldIndex } else { Remove-Item Env:\GIT_INDEX_FILE -ErrorAction SilentlyContinue }
      Remove-Item $index -Force -ErrorAction SilentlyContinue
    }

    $what = if ($track) { "$($track.artist) - $($track.title)" } else { 'idle' }
    Log "published: $what"
    return (Stamp $commit)
  } finally {
    Remove-Item $tmp,$tar -Recurse -Force -ErrorAction SilentlyContinue
  }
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
