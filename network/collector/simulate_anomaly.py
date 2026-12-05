import random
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

targets = [
    "ROUTER-CORE-01",
    "SW-CORE-01",
    "AP-LOBBY-01"
]

mode = os.environ.get("SIM_MODE", "ANOMALY").upper()

if mode == "NORMAL":
    bandwidth = round(random.uniform(30, 80), 2)
    latency = round(random.uniform(10, 25), 2)
    loss = round(random.uniform(0.01, 0.5), 2)
    cpu = random.randint(20, 40)
    memory = random.randint(30, 50)
elif mode == "ANOMALY":
    bandwidth, latency, loss, cpu, memory = 950, 850, 45, 98, 95
else:
    raise ValueError("Invalid simulation mode")

for name in targets:
    data = {
        "timestamp": os.environ.get("SIM_TIMESTAMP") or datetime.now(timezone.utc).isoformat(),
        "device_id": devices[name]["id"],
        "bandwidth_mbps": bandwidth,
        "latency_ms": latency,
        "packet_loss_percent": loss,
        "cpu_usage_percent": cpu,
        "memory_usage_percent": memory
    }

    response = session.post(
        f"{BASE_URL}/api/metrics",
        json=data,
        timeout=10
    )

    response.raise_for_status()
    print(name, "| ANOMALY | HTTP", response.status_code)
