import time
import joblib
from config import MODEL_PATH, THRESHOLD, INTERVAL
from api_client import get_data, post_anomaly
from data_adapter import build_features

artifact = joblib.load(MODEL_PATH)
model = artifact["model"]
features = artifact["features"]

processed = set()

print("=== HOTELGUARD AI WORKER ===")
print("Model: Isolation Forest")
print("Threshold:", THRESHOLD)

while True:
    try:
        data = build_features()

        if not data.empty:
            existing = get_data("/api/anomalies")

            processed.update(
                int(a["flow_id"])
                for a in existing
                if a.get("flow_id") is not None
            )

            for _, row in data.iterrows():
                flow_id = int(row["flow_id"])

                if flow_id in processed:
                    continue

                sample = row[features].to_frame().T
                sample = sample.astype(float)

                score = float(
                    -model.score_samples(sample)[0]
         )

                is_anomaly = score > THRESHOLD

                print(
                    f"IP: {row['source_ip']} | "
                    f"Score: {score:.6f} | "
                    f"{'ANOMALY' if is_anomaly else 'NORMAL'}"
                )

                if is_anomaly:
                    payload = {
                        "flow_id": flow_id,
                        "source_ip": row["source_ip"],
                        "anomaly_score": score,
                        "is_anomaly": True,
                        "anomaly_type": "Network Anomaly",
                        "description": "Detected by Isolation Forest"
                    }

                    post_anomaly(payload)
                    print("[SUCCESS] Anomaly sent to Cloud")

                processed.add(flow_id)

        print("Waiting for new data...")
        time.sleep(INTERVAL)

    except KeyboardInterrupt:
        print("\nAI Worker stopped.")
        break

    except Exception as error:
        print("[ERROR]", error)
        time.sleep(INTERVAL)
