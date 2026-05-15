@echo off
echo ==============================================
echo CoreGuard Risk Review Console Setup
echo ==============================================

:: Temporarily add the local Node.js to PATH for this script session
set PATH=D:\CoreGaurd_Full_Stack\node-v20.12.2-win-x64;%PATH%

echo.
echo [1/3] Seeding the database...
cd backend
call npm run seed
cd ..

echo.
echo [2/3] Starting Backend API on port 3001 (in a new window)...
cd backend
start cmd /k "echo Starting Backend... && npm run dev"
cd ..

echo.
echo [3/3] Starting Frontend App on port 5173...
cd frontend
call npm run dev
cd ..
