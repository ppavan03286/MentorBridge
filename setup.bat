@echo off
setlocal
cd /d "%~dp0"
echo ==========================================
echo        MentorBridge - First-time Setup
echo ==========================================
where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js and npm were not found. Install Node.js 20 LTS or newer, then reopen this terminal.
  pause
  exit /b 1
)
if not exist "backend\.env" (
  copy "backend\.env.example" "backend\.env" >nul
  echo Created backend\.env from the safe example.
  echo Please edit backend\.env and set MONGO_URI and JWT_SECRET before starting.
)
echo Installing root tools...
call npm install
if errorlevel 1 goto failed
echo Installing backend and frontend packages...
call npm run install:all
if errorlevel 1 goto failed
echo.
echo Setup finished. Check backend\.env, ensure MongoDB is running, then run start.bat.
pause
exit /b 0
:failed
echo.
echo Setup failed. Check the error above and verify your internet connection and npm configuration.
pause
exit /b 1
