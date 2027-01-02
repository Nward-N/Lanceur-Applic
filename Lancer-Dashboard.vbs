' Demarre le serveur sans fenetre, puis ouvre le navigateur
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

shell.CurrentDirectory = fso.GetParentFolderName(WScript.ScriptFullName)
shell.Run "cmd /c node server.js > lanceur.log 2>&1", 0, False

WScript.Sleep 1500
shell.Run "http://localhost:4545"
