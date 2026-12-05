# HotelGuard-AI Network Integration

## Topology
Cisco Packet Tracer 9.0
Total topology devices: 11

## VLAN Segmentation
- VLAN 10: TAMU
- VLAN 20: CCTV
- VLAN 30: STAF
- VLAN 99: MANAJEMEN

## Monitoring Design
- NetFlow Version 9
- SNMP Read Only
- Syslog
- Inter-VLAN Routing
- Access Control List

## Cloud Integration
- HTTPS REST API
- Network Role API Key
- PostgreSQL Database
- Automatic Device Registration
- Synthetic Network Metrics
- Synthetic Network Flows
- Anomaly Injection

## Execution
Run from project root with virtual environment
activated and API_KEY_NETWORK loaded.

python3 network/collector/register_devices.py
python3 network/collector/run_simulation.py

## Limitation
Telemetry is simulated using Packet Tracer
topology, not collected directly from it.
