import subprocess
import sys
import time
from pathlib import Path

BASE = Path(__file__).resolve().parent

def run_script(name):
    subprocess.run(
        [sys.executable, str(BASE / name)],
        check=True
    )

print("=== HotelGuard-AI Network Simulation ===")

try:
    print("Checking Cloud API...")
    run_script("test_connection.py")

    print("Sending Network Flows...")
    run_script("simulate_flows.py")

    print("Injecting Anomaly Metrics...")
    run_script("simulate_anomaly.py")

    time.sleep(3)

    print("Starting Normal Traffic Collector...")
    run_script("collector.py")

except KeyboardInterrupt:
    print("\nSimulation Stopped.")

except subprocess.CalledProcessError as e:
    print("Simulation Failed:", e)
