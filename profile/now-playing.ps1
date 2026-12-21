# Refreshes the ON REPEAT widget from the Windows media session.
# Works with Yandex Music in a browser or in the desktop app.
# Usage: powershell -ExecutionPolicy Bypass -File profile\now-playing.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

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
$manager = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
$session = $manager.GetCurrentSession()

$track = $null
if ($session) {
  $playback = $session.GetPlaybackInfo()
  if ("$($playback.PlaybackStatus)" -eq 'Playing') {
    $props = Await ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
    if ($props.Title) {
      $track = [pscustomobject]@{ title = $props.Title; artist = $props.Artist }
    }
  }
}

if ($track) { node (Join-Path $root 'set-track.mjs') $track.title $track.artist }
else { node (Join-Path $root 'set-track.mjs') }

node (Join-Path $root 'build.mjs')
if ($track) { "now playing: $($track.artist) - $($track.title)" }
else { 'nothing playing: fallback track from config.json' }
