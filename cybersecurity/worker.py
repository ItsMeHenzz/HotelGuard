from urllib.error import HTTPError

import time

from config import INTERVAL
from api_client import get_data, post_alert
from detector import detect_threat

print("=== HOTELGUARD CYBER SECURITY WORKER ===")
print("Mode: Rule-Based + AI Detection")
print("Interval:", INTERVAL, "seconds")

while True:
    try:
        flows = get_data("/api/flows")
        anomalies = get_data("/api/anomalies")
        existing = get_data("/api/security-alerts")

        processed = {
            (a["flow_id"], a["alert_type"])
            for a in existing
            if a.get("flow_id") is not None
        }

        anomaly_map = {
            a["flow_id"]: a
            for a in anomalies
            if a.get("flow_id") is not None
            and a.get("is_anomaly")
        }

        for flow in flows:
            flow_id = flow["id"]

            anomaly = anomaly_map.get(flow_id)

            alert = detect_threat(flow, anomaly)

            if alert is None:
                continue

            key = (flow_id, alert["alert_type"])

            if key in processed:
                continue

            try:
                post_alert(alert)
            except HTTPError as error:
                if error.code == 409:
                    processed.add(key)
                    continue
                raise

            processed.add(key)

            print(
                f'[THREAT] Flow {flow_id} | '
                f'{alert["source_ip"]} | '
                f'{alert["alert_type"]} | '
                f'{alert["severity"].upper()}'
            )

            print("[SUCCESS] Alert sent to Cloud")

        print("Waiting for new threats...")
        time.sleep(INTERVAL)

    except KeyboardInterrupt:
        print("\nCyber Worker stopped.")
        break

    except Exception as error:
        print("[ERROR]", error)
        time.sleep(INTERVAL)
