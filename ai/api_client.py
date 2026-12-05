import requests
from config import BASE_URL, HEADERS, CERT

def get_data(endpoint):
    all_data = []
    limit = 1000
    offset = 0

    while True:
        response = requests.get(
            BASE_URL + endpoint,
            headers=HEADERS,
            params={
                "limit": limit,
                "offset": offset
            },
            verify=CERT,
            timeout=30
        )

        response.raise_for_status()
        batch = response.json()

        all_data.extend(batch)

        if len(batch) < limit:
            break

        offset += limit

    return all_data

def post_anomaly(payload):
    response = requests.post(
        BASE_URL + "/api/anomalies",
        headers=HEADERS,
        json=payload,
        verify=CERT,
        timeout=15
    )

    response.raise_for_status()
    return response.json()


if __name__ == "__main__":
    for endpoint in ["/api/metrics", "/api/flows"]:
        data = get_data(endpoint)
        print("\nEndpoint:", endpoint)
        print("Type:", type(data))

        if isinstance(data, list):
            print("Total:", len(data))
            print("Sample:", data[0] if data else None)
        else:
            print("Sample:", str(data)[:1500])
