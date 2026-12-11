@echo off
cd /d %~dp0
echo === DineFlow Camera Agent install ===
python --version || (echo Python 3.10+ install karein: https://www.python.org/downloads/  ("Add to PATH" tick karein) & pause & exit /b 1)
python -m venv .venv
call .venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
if not exist config.json copy config.example.json config.json
python -c "from ultralytics import YOLO; YOLO('yolo11n-pose.pt')"
echo.
echo Install mukammal. Ab config.json mein api_url aur agent_key likhein, phir start_agent.bat chalayein.
pause
