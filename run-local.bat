@echo off
REM Mill Prime Tiny - run locally (demo). Use: run-local.bat real  for an empty business.
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22.14+ from https://nodejs.org & pause & exit /b 1)
if not exist node_modules (call npm ci || (pause & exit /b 1))
call npm run web || (pause & exit /b 1)
start "" cmd /c "timeout /t 6 >nul & start http://localhost:3000"
if /i "%1"=="real" (
  if "%DEVELOPER_PASSWORD%"=="" set /p DEVELOPER_PASSWORD=Developer password ^(12+ chars, first run only^): 
  call npm run serve
) else (
  call npm run demo
)
pause
