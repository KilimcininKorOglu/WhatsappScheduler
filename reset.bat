@echo off
title WhatsApp Message Scheduler - Reset
color 0C

echo.
echo ============================================
echo   WhatsApp Message Scheduler - RESET
echo ============================================
echo.
echo This will reset the application to clean state:
echo.
echo What will be deleted:
echo - WhatsApp authentication session (.wwebjs_auth/)
echo - Scheduled messages (scheduledMessages.json)
echo - Application logs (log.txt)
echo - QR code image (public/qr-code.png)
echo.
echo What will be KEPT:
echo - Your .env configuration
echo - Dependencies (node_modules/)
echo - Source code files
echo.

set /p confirm="Are you sure you want to reset? (Y/N): "
if /i not "%confirm%"=="Y" (
    echo.
    echo Reset cancelled.
    pause
    exit /b 0
)

echo.
echo [INFO] Resetting application...

REM Remove WhatsApp session data
if exist ".wwebjs_auth" (
    echo [INFO] Removing WhatsApp session data...
    rmdir /s /q ".wwebjs_auth" 2>nul
    echo [SUCCESS] WhatsApp session data removed
)

REM Remove scheduled messages
if exist "scheduledMessages.json" (
    echo [INFO] Removing scheduled messages...
    del "scheduledMessages.json" 2>nul
    echo [SUCCESS] Scheduled messages removed
)

REM Remove logs
if exist "log.txt" (
    echo [INFO] Removing application logs...
    del "log.txt" 2>nul
    echo [SUCCESS] Application logs removed
)

REM Remove QR code image
if exist "public\qr-code.png" (
    echo [INFO] Removing QR code image...
    del "public\qr-code.png" 2>nul
    echo [SUCCESS] QR code image removed
)

echo.
echo ============================================
echo   RESET COMPLETE!
echo ============================================
echo.
echo The application has been reset to clean state.
echo.
echo Next steps:
echo 1. Run start.bat to start the application
echo 2. You will need to scan WhatsApp QR code again
echo 3. All previous scheduled messages are deleted
echo.
echo Your .env configuration and dependencies are preserved.
echo.
pause