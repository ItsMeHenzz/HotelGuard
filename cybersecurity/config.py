import os

BASE_URL = os.getenv(
    "CYBER_BASE_URL",
    "https://192.168.174.141"
).rstrip("/")

API_KEY = os.environ["API_KEY_CYBER"]

CA_CERT = os.getenv(
    "CYBER_CA_CERT",
    "nginx/ssl/hotelguard.crt"
)

INTERVAL = 10

HIGH_CONNECTION_COUNT = 1000
CRITICAL_CONNECTION_COUNT = 3000

HIGH_ANOMALY_SCORE = 0.82
CRITICAL_ANOMALY_SCORE = 0.90
