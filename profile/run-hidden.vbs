' Runs the now-playing publisher without a console window.
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
cmd = "powershell.exe -NoProfile -ExecutionPolicy Bypass -File """ & dir & "\auto-publish.ps1"""
CreateObject("WScript.Shell").Run cmd, 0, False
