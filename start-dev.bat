@echo off
title WFH Attendance - Local Dev Launcher
echo Starting Backend (port 3000) and Frontend (port 5173)...

set "PATH=C:\Program Files\nodejs;%PATH%"

start "WFH Backend (Port 3000)" cmd /k "cd /d "%~dp0backend" && npm.cmd run start:dev"
start "WFH Frontend (Port 5173)" cmd /k "cd /d "%~dp0frontend" && npm.cmd run dev"

echo.
echo Both servers are launching in separate windows!
echo Wait a few seconds, then open: http://localhost:5173
timeout /t 4 >nul
start http://localhost:5173
