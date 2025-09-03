@echo off
title WhatsApp Message Scheduler - Installation
color 0B

echo.
echo ============================================
echo   WhatsApp Message Scheduler - SETUP
echo ============================================
echo.

REM Check if Node.js is installed
echo [1/4] Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed!
    echo.
    echo Please download and install Node.js from: https://nodejs.org/
    echo Recommended version: Node.js 18 or higher
    echo.
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
    echo [SUCCESS] Node.js !NODE_VERSION! is installed
)

echo.
echo [2/4] Installing dependencies...
npm install
if errorlevel 1 (
    echo.
    echo [ERROR] Failed to install dependencies!
    echo Please check your internet connection and try again.
    echo.
    pause
    exit /b 1
)

echo.
echo [SUCCESS] Dependencies installed successfully!

echo.
echo [3/4] Setting up environment configuration...
if not exist ".env" (
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo [SUCCESS] .env file created from template
    ) else (
        echo [ERROR] .env.example not found!
        pause
        exit /b 1
    )
) else (
    echo [INFO] .env file already exists
)

echo.
echo [4/4] Opening configuration file...
echo.
echo ============================================
echo   IMPORTANT: Configure Your Settings
echo ============================================
echo.
echo Please set the following REQUIRED variables:
echo.
echo   LOGIN_USERNAME = Your admin username
echo   LOGIN_PASSWORD = Your secure password (NOT 123456!)
echo   JWT_SECRET = Minimum 32 character secret key
echo.
echo Optional settings:
echo   PORT = 3000 (default)
echo   TZ = Europe/Istanbul (default)
echo.
echo Press any key to open .env file for editing...
pause >nul

notepad .env

echo.
echo ============================================
echo   SETUP COMPLETE!
echo ============================================
echo.
echo Next steps:
echo 1. Make sure you configured .env file properly
echo 2. Double-click start.bat to run the application
echo 3. Open http://localhost:3000 in your browser
echo 4. Login with your configured credentials
echo 5. Scan WhatsApp QR code to authenticate
echo.
echo Files created:
echo - .env (configuration file)
echo - node_modules/ (dependencies)
echo.
echo To start the application: start.bat
echo To reinstall: delete node_modules and run install.bat again
echo.
pause