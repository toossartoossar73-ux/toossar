@echo off
setlocal

REM Change directory to repo root as requested
cd /d "c:\Users\Toossar\Desktop\gecometo_-_complete_business_management_system_ue130o_alphaproject"

REM Optional: Port for frontend (default 5174)
set "PORT=%~1"
if "%PORT%"=="" set "PORT=5174"

echo Starting backend on http://localhost:5001 ...
start "Backend" /min cmd /c "npm run dev --prefix backend"

echo Starting frontend (Vite) on http://localhost:%PORT% ...
start "Frontend" /min cmd /c "npm run dev -- --port %PORT%"

echo Done. Two minimized windows were launched (Frontend & Backend).
echo Close those windows to stop the servers.

exit /b 0