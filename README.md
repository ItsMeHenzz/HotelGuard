# HotelGuard-AI

## Project Overview

Pengembangan Platform Monitoring Performa dan Keamanan
Jaringan Hotel Berbasis Cloud dengan AI-Based Anomaly Detection.

HotelGuard-AI merupakan platform monitoring terintegrasi
untuk memantau performa jaringan, mendeteksi anomali,
dan mengidentifikasi potensi ancaman keamanan secara otomatis.

## Team Responsibilities

| Role | Responsibility |
|---|---|
| Network | Network topology and traffic simulation |
| Cloud Computing | Infrastructure, API, database and monitoring |
| AI | Isolation Forest anomaly detection |
| Cybersecurity | Threat detection and security alerts |
| Web Deployment | Real-time monitoring dashboard |

## Technology Stack

- Ubuntu Server and VMware
- Cisco Packet Tracer
- Python
- Docker and Docker Compose
- FastAPI
- PostgreSQL
- Nginx and HTTPS
- Prometheus and Node Exporter
- Grafana
- Scikit-learn and Isolation Forest
- React, Vite and Recharts
- Tailscale
- GitHub

## System Architecture

Network Simulator
    -> Cloud API
    -> PostgreSQL
    -> AI Anomaly Detection
    -> Cybersecurity Detection
    -> Web Dashboard

AI and cybersecurity workers operate asynchronously.

## Project Structure

- network/ : Network simulation and collector
- cloud/ : Cloud computing resources
- backend/ : FastAPI backend
- database/ : Database configuration
- ai/ : AI model and inference worker
- cybersecurity/ : Security detection worker
- frontend/ : Web dashboard
- nginx/ : Reverse proxy configuration
- monitoring/ : Infrastructure monitoring
- deploy/ : Deployment configuration
- docs/ : Technical documentation

## Deployment Requirements

- Ubuntu Server
- Docker and Docker Compose
- Python virtual environment
- Node.js and npm for frontend build
- Environment variables configured using .env.example
- Role-specific API keys
- TLS certificate and private key
- Private Nginx authentication configuration

Sensitive configuration files are excluded from Git.

## Running the Platform

After completing the required configuration:

    docker compose up -d
    docker compose ps

## Dashboard Access

Local deployment address:

    https://192.168.174.141/web/

API documentation:

    https://192.168.174.141/docs

The address depends on the server network configuration.

## Testing

Normal traffic:

    bash test-normal.sh

Anomaly traffic:

    bash test-anomaly.sh

Continuous normal traffic:

    bash start-live.sh

Stop continuous simulation before injecting anomalies
and use separate minute windows for AI evaluation.

## Automatic Startup

The Docker containers use the unless-stopped restart policy.

The network simulator uses a systemd service located in:

    deploy/systemd/hotelguard-network.service

The service must be installed and enabled on the host.

## Security

- HTTPS encryption
- Role-based API access
- API key authentication
- Nginx Basic Authentication
- Private remote access through Tailscale
- Database backup and recovery

## Project Scope

Network telemetry is generated through simulation.
AI inference, security detection, database storage,
API communication and dashboard updates are implemented
as operational components.

Infrastructure monitoring uses actual server metrics.

The AI threshold is calibrated for the simulation scenario
and does not represent independently validated accuracy.

## Documentation

See docs/INTEGRATION.md for integration details.

## License

Academic project for educational purposes.
