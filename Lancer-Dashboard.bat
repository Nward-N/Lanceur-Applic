@echo off
rem Alternative au .vbs : demarre Applic puis ouvre le navigateur
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js est introuvable : https://nodejs.org & pause & exit /b 1)
powershell -NoProfile -Command "Start-Process node -ArgumentList server.js -WindowStyle Hidden"
timeout /t 2 /nobreak >nul
start "" http://localhost:4545
