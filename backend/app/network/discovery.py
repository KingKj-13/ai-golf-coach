"""
Local network discovery and QR code generation for iPhone camera connection.
"""
import io
import base64
import qrcode
from typing import Dict, Any

from backend.app.network.certs import get_local_ip

def generate_qr_code_data_url(url: str) -> str:
    """
    Generates a high-contrast QR code image as a base64 data URL.
    """
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#10b981", back_color="#090d16") # Emerald on dark slate

    buffered = io.BytesIO()
    img.save(buffered, format="PNG")
    img_b64 = base64.b64encode(buffered.getvalue()).decode("utf-8")
    return f"data:image/png;base64,{img_b64}"

def get_network_info(port: int = 5173, protocol: str = "https") -> Dict[str, Any]:
    """
    Returns local network info, camera URL, and QR code for iPhone Safari connection.
    """
    ip = get_local_ip()
    camera_url = f"{protocol}://{ip}:{port}/camera"
    cert_url = f"{protocol}://{ip}:8000/api/network/cert.pem"
    qr_data = generate_qr_code_data_url(camera_url)

    return {
        "local_ip": ip,
        "port": port,
        "protocol": protocol,
        "camera_url": camera_url,
        "cert_url": cert_url,
        "qr_code_data_url": qr_data,
        "setup_instructions": [
            f"1. Make sure iPhone is on the same local Wi-Fi as your Mac.",
            f"2. Scan the QR code or open {camera_url} in Safari on your iPhone.",
            f"3. When prompted 'This Connection Is Not Private' (self-signed local cert), tap 'Show Details' -> 'visit this website'.",
            f"4. Allow camera permissions when prompted by iOS Safari."
        ]
    }
