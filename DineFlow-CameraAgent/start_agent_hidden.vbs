' Runs the DineFlow Camera Agent in the background (no window) and restarts it if it stops.
' Log: data\agent.log
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
If Not fso.FolderExists(dir & "\data") Then fso.CreateFolder(dir & "\data")
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = dir
q = Chr(34)
py = dir & "\.venv\Scripts\pythonw.exe"
If Not fso.FileExists(py) Then
  MsgBox "Agent is not installed yet. Run install_windows.bat first.", 48, "DineFlow Camera Agent"
  WScript.Quit 1
End If
cmd = q & py & q & " -m dineflow_agent.agent --config " & q & dir & "\config.json" & q & " --log-file " & q & dir & "\data\agent.log" & q
Do
  sh.Run cmd, 0, True
  WScript.Sleep 5000
Loop
