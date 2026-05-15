@echo off
echo ========================================
echo SafeNet Mobile - Installation Script
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed. Please install Node.js 18+ first.
    echo         Download from: https://nodejs.org/
    pause
    exit /b 1
)

echo [OK] Node.js version:
node --version
echo.

REM Check if npm is installed
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] npm is not installed.
    pause
    exit /b 1
)

echo [OK] npm version:
npm --version
echo.

REM Install dependencies
echo [INFO] Installing dependencies...
call npm install

if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo [OK] Dependencies installed successfully!
echo.

REM Get local IP address
echo [INFO] Detecting your local IP address...
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
    set LOCAL_IP=%%a
    goto :found_ip
)

:found_ip
set LOCAL_IP=%LOCAL_IP:~1%

if "%LOCAL_IP%"=="" (
    echo [WARNING] Could not detect IP address automatically
    echo           Please update manually in:
    echo           - src\lib\api.js (line 4)
    echo           - src\lib\socket.js (line 3)
) else (
    echo [OK] Your local IP: %LOCAL_IP%
    echo.
    echo [INFO] Update these files with your IP:
    echo        1. src\lib\api.js - Line 4:
    echo           const API_URL = 'http://%LOCAL_IP%:5000/api';
    echo.
    echo        2. src\lib\socket.js - Line 3:
    echo           const SOCKET_URL = 'http://%LOCAL_IP%:5000';
)

echo.
echo ========================================
echo Installation Complete!
echo ========================================
echo.
echo Next Steps:
echo.
echo 1. Update API URLs (see above)
echo 2. Start backend server:
echo    cd ..\backend
echo    npm run dev
echo.
echo 3. Start mobile app:
echo    npm start
echo.
echo 4. Scan QR code with Expo Go app
echo.
echo For detailed instructions, see:
echo    - QUICKSTART.md (5-minute guide)
echo    - SETUP.md (full setup guide)
echo.
echo Test credentials:
echo    Badge: POL-042
echo    Password: password123
echo.
pause
