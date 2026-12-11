@echo off
del "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\DineFlow Camera Agent.vbs" 2>nul
echo Auto-start is OFF.
call "%~dp0stop_agent.bat"
