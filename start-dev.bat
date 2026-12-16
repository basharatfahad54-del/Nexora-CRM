@echo off
cd "D:\Nexora-CRM-main"
echo Starting Nexora CRM development servers...
echo.
echo Starting backend (NestJS API) on port 4000...
npm run start:dev --workspace=apps/api > backend.log 2>&1 &
BACKEND_PID=$!
echo Backend PID: !BACKEND_PID
echo.
echo Starting frontend (Next.js) on port 3000...
npm run dev --workspace=apps/web > frontend.log 2>&1 &
FRONTEND_PID=$!
echo Frontend PID: !FRONTEND_PID
echo.
echo "Backend: http://localhost:4000"
echo "Frontend: http://localhost:3000"
echo.
echo Press Ctrl+C to stop both servers.
echo.

:wait
timeout /t 5 /nobreak > nul
tasklist | find "node.exe" > nul
if %errorlevel% equ 0 (
    goto wait
) else (
    echo One or both servers stopped.
    taskkill /PID !BACKEND_PID! /F 2>nul
    taskkill /PID !FRONTEND_PID! /F 2>nul
)