import os
import requests

BASE_URL = "https://192.168.174.141"
CERT = "nginx/ssl/hotelguard.crt"

headers = {
    "X-API-Key": os.environ["API_KEY_AI"]
}

endpoints = [
    "/api/metrics",
    "/api/flows",
    "/api/anomalies"
]

for endpoint in endpoints:
    response = requests.get(
        BASE_URL + endpoint,
        headers=headers,
        verify=CERT,
        timeout=15
    )

    print("\nEndpoint:", endpoint)
    print("HTTP Status:", response.status_code)

    if response.status_code == 200:
        data = response.json()
        print("Sample:", str(data)[:1500])
    else:
        print(response.text)

print("\n=== AI API TEST COMPLETE ===")
