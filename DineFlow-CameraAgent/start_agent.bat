@echo off
cd /d %~dp0
call .venv\Scripts\activate
:loop
python -m dineflow_agent.agent --config config.json
echo Agent band ho gaya — 5 second mein dobara start...
timeout /t 5 >nul
goto loop
