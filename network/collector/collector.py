import requests
import random
import time
import os
import json

BASE_URL = "https://192.168.174.141"
CERT = "nginx/ssl/hotelguard.crt"

headers = {
    "X-API-Key": os.environ["API_KEY_NETWORK"]
}

with open("network/config/devices.json") as f:
    topology = json.load(f)

names = {d["device_name"] for d in topology}

response = requests.get(
    f"{BASE_URL}/api/devices",
    headers=headers,
    verify=CERT,
    timeout=10
)

response.raise_for_status()

devices = [
    d for d in response.json()
    if d["device_name"] in names
]

if len(devices) != len(names):
    raise RuntimeError("Device inventory incomplete")

print("=== HotelGuard-AI Network Collector ===")
print("Monitoring devices:", len(devices))

try:
    while True:
        for device in devices:
            data = {
                "device_id": device["id"],
                "bandwidth_mbps": round(random.uniform(10, 80), 2),
                "latency_ms": round(random.uniform(5, 30), 2),
                "packet_loss_percent": round(random.uniform(0, 1), 2),
                "cpu_usage_percent": round(random.uniform(10, 60), 2),
                "memory_usage_percent": round(random.uniform(20, 70), 2)
            }

            response = requests.post(
                f"{BASE_URL}/api/metrics",
                json=data,
                headers=headers,
                verify=CERT,
                timeout=10
            )

            response.raise_for_status()

            print(device["device_name"],
                  "| HTTP", response.status_code)

        print("--- Next cycle in 10 seconds ---")
        time.sleep(10)

except KeyboardInterrupt:
    print("\nCollector stopped.")
