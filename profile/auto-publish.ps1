# Scheduled wrapper: refresh the NOW PLAYING widget and publish changes.
# Runs every minute via Task Scheduler while the user is logged on.
# Remove the task with: schtasks /Delete /TN "shidot3m now playing" /F
$ErrorActionPreference = 'Continue'
$PushCooldownMinutes = 1
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$repo = Split-Path -Parent $root
$log = Join-Path $env:TEMP 'shidot3m-now-playing.log'
$lock = Join-Path $env:TEMP 'shidot3m-now-playing.lock'

function Log([string]$m) { "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $m" | Out-File -FilePath $log -Append -Encoding utf8 }

if (Test-Path $lock) {
  if (((Get-Date) - (Get-Item $lock).LastWriteTime).TotalMinutes -lt 10) { exit 0 }
}
Set-Content -Path $lock -Value $PID
try {
  # recover from a crash or reboot in the middle of a rebase
  if ((Test-Path (Join-Path $repo '.git\rebase-merge')) -or (Test-Path (Join-Path $repo '.git\rebase-apply'))) {
    git -C $repo rebase --abort *>> $log
    Log 'aborted stale rebase'
  }
  $branch = git -C $repo rev-parse --abbrev-ref HEAD 2>> $log
  if ($branch -ne 'main') {
    git -C $repo checkout main *>> $log
    Log "checked out main (was $branch)"
  }
  & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'now-playing.ps1') *>> $log

  $changed = git -C $repo status --porcelain -- README.md profile/cover.svg profile/mobile.svg profile/state.json 2>> $log
  if (-not $changed) { Log 'no changes'; exit 0 }

  $lastPush = git -C $repo log -1 --format=%ct --grep '^Now playing:' 2>> $log
  if ($lastPush) {
    $age = ((Get-Date).ToUniversalTime() - [DateTimeOffset]::FromUnixTimeSeconds([long]$lastPush).UtcDateTime).TotalMinutes
    if ($age -lt $PushCooldownMinutes) {
      Log ("cooldown: {0:N0} min left, changes kept" -f ($PushCooldownMinutes - $age))
      exit 0
    }
  }

  $track = (Get-Content (Join-Path $root 'state.json') -Raw | ConvertFrom-Json).track
  $msg = if ($track) { "Now playing: $($track.artist) - $($track.title) [skip ci]" } else { 'Now playing: idle [skip ci]' }
  git -C $repo add -- README.md profile/cover.svg profile/mobile.svg profile/state.json *>> $log
  git -C $repo commit -m $msg *>> $log
  git -C $repo push *>> $log
  if ($LASTEXITCODE -ne 0) {
    Log 'push rejected, reconciling with origin'
    git -C $repo fetch origin *>> $log
    if ($LASTEXITCODE -ne 0) { Log 'offline: fetch failed, retry next run'; exit 0 }
    git -C $repo rebase origin/main *>> $log
    if ($LASTEXITCODE -ne 0) {
      git -C $repo rebase --abort *>> $log
      $top = git -C $repo log -1 --format=%s
      if ($top -match '^Now playing:') {
        git -C $repo reset --hard origin/main *>> $log
        Log 'conflict: reset to origin, widget regenerates next run'
      } else {
        Log 'conflict: manual fix needed'
      }
      exit 0
    }
    git -C $repo push *>> $log
    Log ("retry push exit: $LASTEXITCODE")
  } else {
    Log "pushed: $msg"
  }
} finally {
  Remove-Item $lock -ErrorAction SilentlyContinue
}
