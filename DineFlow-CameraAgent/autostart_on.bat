@echo off
cd /d "%~dp0"
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
> "%STARTUP%\DineFlow Camera Agent.vbs" echo CreateObject("WScript.Shell").Run """%~dp0start_agent_hidden.vbs""", 0, False
echo Auto-start is ON - the agent will start by itself in the background every time Windows starts.
echo Starting it now...
wscript "%~dp0start_agent_hidden.vbs"
pause
