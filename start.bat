@echo off
setlocal
cd /d "%~dp0"
if not exist "backend\.env" (
  echo ERROR: backend\.env is missing.
  echo Run setup.bat first, then edit backend\.env.
  pause
  exit /b 1
)
echo Starting MentorBridge backend and frontend...
call npm run dev
pause
