@echo off
echo ==========================================
echo       KhoKho Frontend Starter
echo ==========================================
echo.
echo Option 1: Standard mode
echo Option 2: Tunnel mode
echo.
set /p choice="Enter option (1 or 2): "

if not exist "frontend\package.json" (
    echo ERROR: frontend\package.json not found.
    pause
    exit /b 1
)

pushd frontend

if "%choice%"=="2" (
    echo Starting in TUNNEL mode...
    cmd /c "npx expo start --tunnel"
) else (
    echo Starting in STANDARD mode...
    cmd /c "npx expo start"
)
popd
pause
