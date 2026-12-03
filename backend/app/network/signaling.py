"""
WebRTC Signaling and Camera Control Hub for Mac-iPhone Local Streaming.
Enables real-time SDP exchange, ICE candidate routing, and remote recording control.
"""
import json
import logging
from typing import Dict, Set, Optional
from fastapi import WebSocket, WebSocketDisconnect

logger = logging.getLogger("webrtc_hub")

class WebRTCSignalingHub:
    def __init__(self):
        # Maps client_type -> WebSocket
        self.mac_clients: Set[WebSocket] = set()
        self.phone_clients: Set[WebSocket] = set()
        self.phone_status: Dict[str, any] = {
            "connected": False,
            "fps": 0,
            "resolution": "Unknown",
            "facing": "environment",
            "is_recording": False
        }

    async def connect(self, websocket: WebSocket, client_type: str):
        await websocket.accept()
        if client_type == "mac":
            self.mac_clients.add(websocket)
            logger.info("Mac dashboard connected to WebRTC signaling.")
            # Send current phone status immediately to Mac
            await websocket.send_text(json.dumps({
                "type": "PHONE_STATUS",
                "status": self.phone_status
            }))
        elif client_type == "phone":
            self.phone_clients.add(websocket)
            self.phone_status["connected"] = True
            logger.info("iPhone camera client connected to WebRTC signaling.")
            # Notify Mac dashboard
            await self.broadcast_to_mac({
                "type": "PHONE_CONNECTED",
                "status": self.phone_status
            })

    async def disconnect(self, websocket: WebSocket, client_type: str):
        if client_type == "mac":
            self.mac_clients.discard(websocket)
            logger.info("Mac dashboard disconnected.")
        elif client_type == "phone":
            self.phone_clients.discard(websocket)
            self.phone_status["connected"] = False
            self.phone_status["is_recording"] = False
            logger.info("iPhone camera disconnected.")
            await self.broadcast_to_mac({
                "type": "PHONE_DISCONNECTED",
                "status": self.phone_status
            })

    async def broadcast_to_mac(self, message: dict):
        text = json.dumps(message)
        dead = []
        for ws in self.mac_clients:
            try:
                await ws.send_text(text)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.mac_clients.discard(ws)

    async def broadcast_to_phone(self, message: dict):
        text = json.dumps(message)
        dead = []
        for ws in self.phone_clients:
            try:
                await ws.send_text(text)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.phone_clients.discard(ws)

    async def handle_message(self, websocket: WebSocket, client_type: str, raw_text: str):
        try:
            msg = json.loads(raw_text)
            msg_type = msg.get("type")

            # 1. Forward WebRTC signaling (Offer, Answer, ICE Candidates)
            if client_type == "phone":
                # Message from iPhone -> forward to Mac
                if msg_type in ["offer", "answer", "candidate"]:
                    await self.broadcast_to_mac(msg)
                elif msg_type == "PHONE_STATUS":
                    self.phone_status.update(msg.get("status", {}))
                    await self.broadcast_to_mac({
                        "type": "PHONE_STATUS",
                        "status": self.phone_status
                    })
            elif client_type == "mac":
                # Message from Mac -> forward to iPhone
                if msg_type in ["offer", "answer", "candidate"]:
                    await self.broadcast_to_phone(msg)
                elif msg_type in ["START_RECORDING", "STOP_RECORDING"]:
                    self.phone_status["is_recording"] = (msg_type == "START_RECORDING")
                    await self.broadcast_to_phone(msg)
                    # Acknowledge to Mac
                    await self.broadcast_to_mac({
                        "type": "RECORDING_STATE",
                        "is_recording": self.phone_status["is_recording"]
                    })
        except Exception as e:
            logger.error(f"Error handling signaling message: {e}")

hub = WebRTCSignalingHub()
