@echo off
cd /d "%~dp0"
set /p VID=Enter the video file path - or drag the file here: 
".venv\Scripts\python.exe" -m dineflow_agent.agent --demo %VID% --show
pause
