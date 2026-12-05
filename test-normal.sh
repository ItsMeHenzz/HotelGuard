#!/bin/bash
set -e
cd /hotelGuard-AI

set -a
source .env
set +a

export SIM_MODE=NORMAL
export SIM_TIMESTAMP=$(date -u +%Y-%m-%dT%H:%M:%S+00:00)

echo "=== NORMAL TRAFFIC SIMULATION ==="

network/.venv/bin/python network/collector/simulate_anomaly.py
network/.venv/bin/python network/collector/simulate_flows.py

echo "=== SIMULATION COMPLETED ==="
