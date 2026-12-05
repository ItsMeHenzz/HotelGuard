import json
import ssl
from urllib.request import Request, urlopen
from config import BASE_URL, API_KEY, CA_CERT

context = ssl.create_default_context(cafile=CA_CERT)

HEADERS = {
    "X-API-Key": API_KEY,
    "Content-Type": "application/json"
}


def request_api(endpoint, method="GET", payload=None):
    data = None

    if payload is not None:
        data = json.dumps(payload).encode()

    request = Request(
        BASE_URL + endpoint,
        data=data,
        headers=HEADERS,
        method=method
    )

    with urlopen(
        request,
        context=context,
        timeout=15
    ) as response:
        return json.loads(response.read())


def get_data(endpoint):
    records = []
    offset = 0

    while True:
        batch = request_api(
            f"{endpoint}?limit=1000&offset={offset}"
        )

        records.extend(batch)

        if len(batch) < 1000:
            break

        offset += 1000

    return records


def post_alert(payload):
    return request_api(
        "/api/security-alerts",
        method="POST",
        payload=payload
    )


if __name__ == "__main__":
    print("=== CYBER API TEST ===")

    for endpoint in [
        "/api/flows",
        "/api/anomalies",
        "/api/security-alerts"
    ]:
        data = get_data(endpoint)

        print("Endpoint:", endpoint)
        print("Total:", len(data))
        print("Status: SUCCESS")
        print()

    print("=== TEST COMPLETE ===")
