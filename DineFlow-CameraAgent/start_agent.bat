@echo off
cd /d "%~dp0"
title DineFlow Camera Agent
if not exist ".venv\Scripts\python.exe" (
  echo [ERROR] Agent is not installed yet. Run install_windows.bat first.
  pause
  exit /b 1
)
if not exist config.json (
  echo [ERROR] config.json is missing. Download it from the panel: Camera Monitoring - Create agent key.
  pause
  exit /b 1
)
:loop
".venv\Scripts\python.exe" -m dineflow_agent.agent --config config.json
echo.
echo Agent stopped - restarting in 5 seconds. Close this window to stop it.
timeout /t 5 >nul
goto loop
