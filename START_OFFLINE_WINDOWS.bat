@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js 18+ is required. Install it first.
 pause
 exit /b 1
)
start "ORT MATH LAB 12.0 OFFLINE" cmd /k "node offline-server.js"
timeout /t 2 /nobreak >nul
start "" http://localhost:3000
