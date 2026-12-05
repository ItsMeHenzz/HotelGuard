import requests

BASE_URL = "https://192.168.174.141"

try:
    response = requests.get(
        f"{BASE_URL}/health",
        verify="nginx/ssl/hotelguard.crt",
        timeout=10
    )

    print("HTTP Status:", response.status_code)
    print("Response:", response.json())
    response.raise_for_status()
    print("Network Collector Connected!")

except requests.RequestException as e:
    print("Connection Failed:", e)
