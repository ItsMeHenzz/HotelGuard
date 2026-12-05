import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

BASE_URL = os.getenv(
    "AI_API_URL",
    "https://192.168.174.141"
)

API_KEY = os.environ["API_KEY_AI"]

CERT = os.getenv(
    "AI_CA_CERT",
    str(ROOT / "nginx/ssl/hotelguard.crt")
)

MODEL_PATH = ROOT / "ai/isolation_forest.joblib"

THRESHOLD = float(os.getenv("AI_THRESHOLD", "0.82"))

HEADERS = {
    "X-API-Key": API_KEY
}

INTERVAL = 10
