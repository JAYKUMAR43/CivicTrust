@echo off
setlocal enabledelayedexpansion

echo ============================================================
echo   SMART GOVERNANCE - Tri-Panel Civic Transparency Platform
echo ============================================================
echo.

REM Quick checks
where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found! Install from https://www.python.org/
    pause
    exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found! Install from https://nodejs.org/
    pause
    exit /b 1
)

REM --- Backend Setup & Startup ---
set "BACKEND_DIR=%~dp0backend"
cd /d "%BACKEND_DIR%"

if not exist "smart_governance.db" (
    echo [*] Seeding demo database records...
    python seed.py
)

echo [*] Starting Smart Governance FastAPI Backend (Port 8000)...
start "Smart Governance - Backend API" cmd /k "cd /d "%BACKEND_DIR%" && uvicorn main:app --reload --port 8000"

REM --- Frontend Setup & Startup ---
set "FRONTEND_DIR=%~dp0frontend"
cd /d "%FRONTEND_DIR%"

echo [*] Starting Smart Governance Frontend React App (Port 3000)...
start "Smart Governance - Frontend UI" cmd /k "cd /d "%FRONTEND_DIR%" && npm start"

echo.
echo ============================================================
echo   SERVERS INITIALIZING
echo ============================================================
echo   Backend API  : http://localhost:8000
echo   API Docs     : http://localhost:8000/docs
echo   Frontend App : http://localhost:3000
echo.
echo   DEMO PERSONAS:
echo   * Govt Admin  : admin@gov.in / admin123
echo   * Officer     : officer.pune1@gov.in / officer123
echo   * Citizen     : citizen.rahul@gmail.com / citizen123
echo ============================================================
echo.
echo Launching browser in 6 seconds...
ping 127.0.0.1 -n 7 >nul

start http://localhost:3000

echo.
echo [OK] Smart Governance is running!
echo Keep both terminal windows open.
echo.
pause
