@echo off
title WhatsApp Message Scheduler
color 0A

echo.
echo ============================================
echo   WhatsApp Message Scheduler
echo ============================================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed!
    echo Please download and install Node.js from: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

REM Check if .env file exists
if not exist ".env" (
    echo [WARNING] .env file not found!
    echo.
    echo Creating .env file from .env.example...
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo [SUCCESS] .env file created successfully!
        echo.
        echo [IMPORTANT] Please edit .env file with your settings:
        echo - LOGIN_USERNAME: Your admin username
        echo - LOGIN_PASSWORD: Your secure password
        echo - JWT_SECRET: Minimum 32 character secret key
        echo.
        echo Press any key to open .env file for editing...
        pause >nul
        notepad .env
        echo.
        echo After editing .env file, press any key to continue...
        pause >nul
    ) else (
        echo [ERROR] .env.example file not found!
        echo Please create .env file manually with required settings.
        echo.
        pause
        exit /b 1
    )
)

REM Check if node_modules exists
if not exist "node_modules" (
    echo [INFO] Installing dependencies...
    echo.
    npm install
    if errorlevel 1 (
        echo.
        echo [ERROR] Failed to install dependencies!
        echo Please run: npm install
        echo.
        pause
        exit /b 1
    )
    echo.
    echo [SUCCESS] Dependencies installed successfully!
    echo.
)

echo [INFO] Starting WhatsApp Message Scheduler...
echo.
echo Application will be available at: http://localhost:3000
echo.
echo To stop the application, press Ctrl+C
echo.
echo ============================================
echo.

REM Start the application (dotenv will automatically load .env file)
npm start

echo.
echo [INFO] Application stopped.
pause