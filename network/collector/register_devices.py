import requests
import json
import os

BASE_URL = "https://192.168.174.141"
CERT = "nginx/ssl/hotelguard.crt"

headers = {
    "X-API-Key": os.environ["API_KEY_NETWORK"]
}

with open("network/config/devices.json") as f:
    devices = json.load(f)

success = 0
skipped = 0
failed = 0

for device in devices:
    device["status"] = "online"

    try:
        response = requests.post(
            f"{BASE_URL}/api/devices",
            json=device,
            headers=headers,
            verify=CERT,
            timeout=10
        )

        name = device["device_name"]

        if response.status_code == 201:
            print("[SUCCESS]", name)
            success += 1

        elif response.status_code == 409:
            print("[CONFLICT]", name, response.text)
            skipped += 1

        else:
            print("[FAILED]", name, response.text)
            failed += 1

    except requests.RequestException as e:
        print("[ERROR]", e)
        failed += 1

print("\n=== Registration Summary ===")
print("Success:", success)
print("Conflict:", skipped)
print("Failed:", failed)
