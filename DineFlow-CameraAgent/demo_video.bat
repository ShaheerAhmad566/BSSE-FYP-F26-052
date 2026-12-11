@echo off
cd /d %~dp0
call .venv\Scripts\activate
set /p VID=Video file ka path likhein (ya drag karein):
python -m dineflow_agent.agent --demo %VID% --show
pause
