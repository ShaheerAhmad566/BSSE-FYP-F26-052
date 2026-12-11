@echo off
setlocal
cd /d "%~dp0"
title DineFlow Camera Agent - Install
echo === DineFlow Camera Agent install ===
echo.

rem ---- pick Python: prefer 3.12 / 3.11 (best support for AI libraries), else default python ----
set "PY="
py -3.12 --version >nul 2>&1 && set "PY=py -3.12"
if not defined PY py -3.11 --version >nul 2>&1 && set "PY=py -3.11"
if not defined PY python --version >nul 2>&1 && set "PY=python"
if not defined PY goto :nopython
echo Using:
%PY% --version
echo.

rem ---- virtual environment ----
if not exist ".venv\Scripts\python.exe" (
  echo Creating virtual environment...
  %PY% -m venv .venv
)
if not exist ".venv\Scripts\python.exe" goto :venvfail
set "VPY=.venv\Scripts\python.exe"

echo.
echo Installing packages - this can take 5-15 minutes, please wait...
"%VPY%" -m pip install --upgrade pip
"%VPY%" -m pip install -r requirements.txt
if errorlevel 1 goto :pipfail

echo.
echo Installing tracker helper - optional...
"%VPY%" -m pip install "lap>=0.5.12"
if errorlevel 1 echo [warning] lap could not be installed - the agent will still try to run.

if not exist config.json copy config.example.json config.json >nul

echo.
echo Checking the AI model...
"%VPY%" -c "from ultralytics import YOLO; YOLO('yolo11n-pose.pt'); print('AI model OK')"
if errorlevel 1 goto :modelfail

echo.
echo ===========================================
echo  Install complete. Now run start_agent.bat
echo ===========================================
pause
exit /b 0

:nopython
echo [ERROR] Python not found.
echo Install Python 3.12 from https://www.python.org/downloads/release/python-3128/
echo and tick "Add python.exe to PATH" during install. Then run this file again.
pause
exit /b 1

:venvfail
echo [ERROR] Could not create the virtual environment in this folder.
echo Move the folder to a simple path like C:\DineFlow-CameraAgent and try again.
pause
exit /b 1

:pipfail
echo.
echo [ERROR] Package install failed. Take a screenshot of the red error above and send it.
echo Tip: if you are on Python 3.14, install Python 3.12 and run this file again -
echo      delete the .venv folder first.
pause
exit /b 1

:modelfail
echo.
echo [ERROR] The AI model could not load. Take a screenshot of the error above and send it.
pause
exit /b 1
