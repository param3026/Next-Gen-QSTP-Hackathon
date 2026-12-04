@echo off
setlocal
cd /d "%~dp0"
".venv\Scripts\python.exe" "%~dp0open_dashboard.py"
if errorlevel 1 pause
