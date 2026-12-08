@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 18+ first.
 pause
 exit /b 1
)
node -e "require('express');require('socket.io');require('qrcode');require('pg')" >nul 2>nul
if errorlevel 1 (
 call npm install
 if errorlevel 1 (
  echo Network/package installation failed. Try START_OFFLINE_WINDOWS.bat for practice.
  pause
  exit /b 1
 )
)
start "ORT MATH LAB KG 14.0" cmd /k "node server.js"
timeout /t 3 /nobreak >nul
start "" http://localhost:3000
