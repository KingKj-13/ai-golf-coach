@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo   Starting AI Golf Performance System (Local Server)
echo   Mac/PC Processing Server + iPhone Wireless Camera
echo ========================================================
echo.

rem Select Python executable (prefer local .venv)
if exist ".venv\Scripts\python.exe" (
    set "PYTHON_EXE=.venv\Scripts\python.exe"
    echo [OK] Using local virtual environment: .venv
) else (
    set "PYTHON_EXE=python"
    echo [WARN] .venv not found, using system Python
)

rem Generate certificates for local HTTPS iOS camera support
"%PYTHON_EXE%" -c "from backend.app.network.certs import ensure_local_certificates; ensure_local_certificates()"

rem Display Local IP
for /f "tokens=*" %%i in ('"%PYTHON_EXE%" -c "from backend.app.network.certs import get_local_ip; print(get_local_ip())"') do set LOCAL_IP=%%i
echo Local Wi-Fi IP: %LOCAL_IP%
echo iPhone Camera URL: https://%LOCAL_IP%:5173/camera
echo.

echo Starting FastAPI Processing Backend on port 8000 ...
start "Golf AI Backend" cmd /k "cd /d ""%~dp0"" && ""%PYTHON_EXE%"" -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload"

echo Starting Vite Frontend on port 5173 ...
start "Golf AI Frontend" cmd /k "cd /d ""%~dp0"" && npm.cmd --prefix frontend run dev -- --host"

echo.
echo Both servers started!
echo 1. Open dashboard on this computer at: https://localhost:5173
echo 2. Scan the QR code on your iPhone to stream wireless camera!
echo.
pause
