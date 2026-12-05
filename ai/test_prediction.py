import joblib
import pandas as pd

artifact = joblib.load("ai/isolation_forest.joblib")

model = artifact["model"]
features = artifact["features"]
threshold = artifact["threshold"]

scenarios = {
    "Normal": [25, 15, 0.2, 5],
    "Moderate": [150, 100, 5, 100],
    "Anomaly": [950, 850, 45, 3000]
}

print("=== AI PREDICTION TEST ===")
print(f"Threshold: {threshold:.6f}")

for name, values in scenarios.items():
    data = pd.DataFrame([values], columns=features)

    score = float(-model.score_samples(data)[0])
    is_anomaly = score > threshold

    print(f"\nScenario: {name}")
    print(f"Anomaly Score: {score:.6f}")
    print(f"Is Anomaly: {is_anomaly}")
    print("Result:", "ANOMALY" if is_anomaly else "NORMAL")

print("\n=== TEST COMPLETE ===")
