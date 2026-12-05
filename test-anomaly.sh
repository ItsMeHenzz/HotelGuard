#!/bin/bash
set -e
cd /hotelGuard-AI

set -a
source .env
set +a

export SIM_TIMESTAMP=$(date -u +%Y-%m-%dT%H:%M:%S+00:00)
export SIM_MODE=ANOMALY

echo "=== HotelGuard-AI Anomaly Simulation ==="

network/.venv/bin/python network/collector/simulate_anomaly.py
network/.venv/bin/python network/collector/simulate_flows.py

unset SIM_TIMESTAMP

echo "=== Simulation Completed ==="
echo "Check Swagger for new security alerts."
