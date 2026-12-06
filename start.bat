@echo off
title Sahulat demo
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this again.
  pause
  exit /b 1
)
if not exist "server\node_modules\mongodb-memory-server" (
  echo Installing server packages...
  pushd server
  call npm install
  popd
)
if not exist "client\node_modules" (
  echo Installing client packages...
  pushd client
  call npm install
  popd
)
if not exist "client\dist\index.html" (
  echo Building the web app...
  pushd client
  call npm run build
  popd
)
echo.
echo Starting Sahulat. The browser will open at http://localhost:5000
echo Demo logins: admin@sahulat.test, customer1@sahulat.test, provider1@sahulat.test
echo Password: Demo12345      (keep this window open; close it to stop)
echo.
start "" cmd /c "timeout /t 12 /nobreak >nul & start http://localhost:5000"
pushd server
node src\dev-memory.js
popd
pause
