Option Explicit
Dim sh, fs, root, script, command
Set sh = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
root = fs.GetParentFolderName(WScript.ScriptFullName)
script = fs.BuildPath(root, "scripts\windows-auto-update.js")
sh.CurrentDirectory = root
command = "node.exe " & Chr(34) & script & Chr(34)
On Error Resume Next
sh.Run command, 0, False
If Err.Number <> 0 Then
  MsgBox "Cannot start ELIX background updates. Check that Node.js is installed and on PATH.", 16, "ELIX MCP Hub"
  WScript.Quit 1
End If
