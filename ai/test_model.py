import joblib
import sklearn

print("Scikit-learn:", sklearn.__version__)

artifact = joblib.load("ai/isolation_forest.joblib")

print("Model loaded successfully!")
print("Artifact type:", type(artifact))

if isinstance(artifact, dict):
    for key, value in artifact.items():
        print("\nKey:", key)
        print("Type:", type(value))
        print("Value:", str(value)[:1000])
else:
    print(artifact)
    print("Features:", getattr(
        artifact, "feature_names_in_", None
    ))

print("\n=== MODEL LOAD TEST COMPLETE ===")
