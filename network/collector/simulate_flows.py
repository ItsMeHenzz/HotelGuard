import os
from datetime import datetime, timezone
import requests
import os

BASE_URL = "https://192.168.174.141"
CERT = "nginx/ssl/hotelguard.crt"

session = requests.Session()
session.headers["X-API-Key"] = os.environ["API_KEY_NETWORK"]
session.verify = CERT

response = session.get(
    f"{BASE_URL}/api/devices", timeout=10
)
response.raise_for_status()

devices = {
    d["device_name"]: d for d in response.json()
}

scenarios = [
    ("PC-STAFF-01", "CLOUD-SERVER", 5000, 40, 2, "NORMAL"),
    ("LAPTOP-GUEST-01", "CLOUD-SERVER", 8000, 60, 3, "NORMAL"),
    ("CAM-01", "EDGE-COLLECTOR-01", 500000, 400, 5, "NORMAL"),
    ("LAPTOP-GUEST-01", "CLOUD-SERVER", 9500000, 50000, 3000, "ANOMALY")
]

mode = os.environ.get("SIM_MODE", "ALL").upper()

if mode not in ("ALL", "NORMAL", "ANOMALY"):
    raise ValueError("Invalid simulation mode")

if mode != "ALL":
    scenarios = [s for s in scenarios if s[-1] == mode]

for src, dst, size, packets, connections, label in scenarios:
    data = {
        "timestamp": os.environ.get("SIM_TIMESTAMP") or datetime.now(timezone.utc).isoformat(),
        "device_id": devices["ROUTER-CORE-01"]["id"],
        "source_ip": devices[src]["ip_address"],
        "destination_ip": devices[dst]["ip_address"],
        "source_port": 51000,
        "destination_port": 443,
        "protocol": "TCP",
        "bytes_transferred": size,
        "packet_count": packets,
        "connection_count": connections
    }

    response = session.post(
        f"{BASE_URL}/api/flows",
        json=data,
        timeout=10
    )

    response.raise_for_status()
    print(src, "->", dst, "|", label,
          "| HTTP", response.status_code)
