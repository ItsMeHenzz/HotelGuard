from api_client import get_data
from detector import detect_threat

flows = get_data("/api/flows")
anomalies = get_data("/api/anomalies")

anomaly_map = {
    a["flow_id"]: a
    for a in anomalies
    if a.get("flow_id") is not None
    and a.get("is_anomaly")
}

normal = 0
threats = 0

print("=== CYBER THREAT DETECTION TEST ===")

for flow in flows:
    anomaly = anomaly_map.get(flow["id"])
    alert = detect_threat(flow, anomaly)

    if alert:
        threats += 1

        print(
            f'Flow {flow["id"]} | '
            f'{alert["source_ip"]} | '
            f'{alert["alert_type"]} | '
            f'{alert["severity"].upper()}'
        )

    else:
        normal += 1

print("\n=== DETECTION SUMMARY ===")
print("Total flows:", len(flows))
print("Normal:", normal)
print("Threats:", threats)
print("=== TEST COMPLETE ===")
