@echo off
REM Super Over PC - Windows Setup Script

echo.
echo =========================================
echo   SUPER OVER PC - Setup & Launch
echo =========================================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo.
    echo Please install Node.js from: https://nodejs.org/
    echo Then run this script again.
    echo.
    pause
    exit /b 1
)

echo [✓] Node.js detected
node --version

REM Network compatibility for environments using self-signed certificates
set NODE_TLS_REJECT_UNAUTHORIZED=0

REM Check if dependencies are installed
if not exist "node_modules\" (
    echo.
    echo [*] Installing dependencies... (this may take a minute)
    call npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
)

echo [✓] Dependencies ready

echo.
echo =========================================
echo   STARTING SUPER OVER PC
echo =========================================
echo.

REM Start the game
call npm start

if %errorlevel% neq 0 (
    echo ERROR: Failed to start the game
    echo.
    echo Try:
    echo 1. Delete node_modules folder
    echo 2. Run this script again
    echo.
    pause
    exit /b 1
)
