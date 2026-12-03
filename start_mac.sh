#!/bin/bash
# ========================================================
#   AI Golf Performance System — Startup Script
#   Local Processing Server + iPhone Wireless Camera
# ========================================================

set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR"

echo "========================================================"
echo "  Starting AI Golf Performance System (Local Server)    "
echo "========================================================"
echo ""

# Prefer local .venv
if [ -d ".venv/bin" ]; then
    PYTHON_CMD=".venv/bin/python"
    echo "[OK] Using local virtual environment: .venv"
else
    PYTHON_CMD="python3"
    echo "[INFO] Using system python3"
fi

# Ensure certificates exist
echo "[1/3] Checking local SSL certificates for iOS Safari..."
$PYTHON_CMD -c "from backend.app.network.certs import ensure_local_certificates; ensure_local_certificates()"

# Get local IP
LOCAL_IP=$($PYTHON_CMD -c "from backend.app.network.certs import get_local_ip; print(get_local_ip())")
echo "Local Wi-Fi IP detected: $LOCAL_IP"
echo "iPhone Camera Connection URL: https://$LOCAL_IP:5173/camera"
echo ""

# Start FastAPI backend in background
echo "[2/3] Starting FastAPI Processing Backend on port 8000..."
$PYTHON_CMD -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

# Trap signals to clean up background processes on Ctrl+C
cleanup() {
    echo ""
    echo "Shutting down servers..."
    kill $BACKEND_PID 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# Start Vite Frontend
echo "[3/3] Starting Vite Frontend on https://localhost:5173..."
cd frontend
npm run dev -- --host
