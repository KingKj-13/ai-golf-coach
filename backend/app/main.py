"""
FastAPI entry point for the AI Golf Swing Analysis Application.
"""
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.app.storage.database import init_db
from backend.app.api.routes import router as api_router
from backend.app.network.signaling import hub
from backend.app.network.certs import ensure_local_certificates
from fastapi import WebSocket, WebSocketDisconnect

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("golf_sim")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Initialize database schema and local SSL certs
    logger.info("Initializing Golf Swing SQLite database...")
    init_db()
    logger.info("Database initialized successfully.")
    ensure_local_certificates()
    yield
    # Shutdown
    logger.info("Shutting down Golf Swing Analysis server.")

app = FastAPI(
    title="AI Golf Swing Analysis API",
    description="Phase 1 Computer-Vision Golf Swing Mechanics and Phase Detection System",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global exception on {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal error occurred during video processing.", "error": str(exc)}
    )

app.include_router(api_router)

@app.websocket("/ws/signaling/{client_type}")
async def websocket_signaling_endpoint(websocket: WebSocket, client_type: str):
    await hub.connect(websocket, client_type)
    try:
        while True:
            data = await websocket.receive_text()
            await hub.handle_message(websocket, client_type, data)
    except WebSocketDisconnect:
        await hub.disconnect(websocket, client_type)
    except Exception as e:
        logger.error(f"WebSocket error on {client_type}: {e}")
        await hub.disconnect(websocket, client_type)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
