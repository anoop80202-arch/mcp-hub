Option Explicit
Dim sh, fs, root, shortcut, linkPath, command, rc
Set sh = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
root = fs.GetParentFolderName(WScript.ScriptFullName)
If Not fs.FileExists(fs.BuildPath(root, "scripts\windows-auto-update.js")) Then
  MsgBox "The ELIX auto-update files are missing. Synchronize the ELIX repository first.", 16, "ELIX MCP Hub"
  WScript.Quit 1
End If
If MsgBox("Enable automatic updates from anoop80202-arch/mcp-hub, branch elix-dev? This runs approved repository changes in the background and may restart the app. Close the old ELIX terminal and sync loop before continuing.", 36, "ELIX MCP Hub") <> 6 Then WScript.Quit
linkPath = fs.BuildPath(sh.SpecialFolders("Startup"), "ELIX MCP Hub.lnk")
Set shortcut = sh.CreateShortcut(linkPath)
shortcut.TargetPath = sh.ExpandEnvironmentStrings("%SystemRoot%\System32\wscript.exe")
shortcut.Arguments = Chr(34) & fs.BuildPath(root, "Run ELIX Background.vbs") & Chr(34)
shortcut.WorkingDirectory = root
shortcut.Description = "Start ELIX MCP Hub automatic updates at Windows sign-in"
shortcut.Save
sh.Run Chr(34) & fs.BuildPath(root, "Run ELIX Background.vbs") & Chr(34), 0, False
MsgBox "Automatic updates enabled. Open http://127.0.0.1:5173/ after startup. Logs are in data\elix-auto-update.log.", 64, "ELIX MCP Hub"
sh.Run "http://127.0.0.1:5173/", 1, False
