Option Explicit
Dim sh, fs, root, data, linkPath, stopFile
Set sh = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
root = fs.GetParentFolderName(WScript.ScriptFullName)
linkPath = fs.BuildPath(sh.SpecialFolders("Startup"), "ELIX MCP Hub.lnk")
If fs.FileExists(linkPath) Then fs.DeleteFile linkPath
data = fs.BuildPath(root, "data")
If Not fs.FolderExists(data) Then fs.CreateFolder data
Set stopFile = fs.CreateTextFile(fs.BuildPath(data, "elix-auto-update.stop"), True)
stopFile.Close
MsgBox "Automatic startup disabled. The background supervisor will stop its own application processes.", 64, "ELIX MCP Hub"
