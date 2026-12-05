from config import (
    HIGH_CONNECTION_COUNT,
    CRITICAL_CONNECTION_COUNT,
    HIGH_ANOMALY_SCORE,
    CRITICAL_ANOMALY_SCORE
)


def detect_threat(flow, anomaly=None):
    connections = int(flow.get("connection_count") or 0)
    score = float(
        (anomaly or {}).get("anomaly_score") or 0
    )
    detected = bool(
        (anomaly or {}).get("is_anomaly", False)
    )

    if connections >= CRITICAL_CONNECTION_COUNT:
        alert_type = "Suspected Traffic Flooding"
        severity = "critical"

    elif detected and score >= CRITICAL_ANOMALY_SCORE:
        alert_type = "Severe AI Anomaly"
        severity = "critical"

    elif connections >= HIGH_CONNECTION_COUNT:
        alert_type = "Excessive Connections"
        severity = "high"

    elif detected and score >= HIGH_ANOMALY_SCORE:
        alert_type = "AI Network Anomaly"
        severity = "high"

    elif detected:
        alert_type = "Suspicious Traffic"
        severity = "medium"

    else:
        return None

    return {
        "flow_id": flow["id"],
        "source_ip": flow["source_ip"],
        "destination_ip": flow["destination_ip"],
        "alert_type": alert_type,
        "severity": severity,
        "description": (
            f"Connections: {connections}; "
            f"AI score: {score:.6f}; "
            f"AI anomaly: {detected}"
        ),
        "status": "detected"
    }
