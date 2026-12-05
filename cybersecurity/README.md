# HotelGuard-AI Cyber Security Module

## Overview
The Cyber Security module monitors network flows and AI anomaly detection results to identify potential network security threats automatically.

## Features
- Rule-based threat detection
- AI anomaly correlation
- Suspected traffic flooding detection
- Threat severity classification
- Automatic security alert submission
- Duplicate alert prevention
- HTTPS communication
- Role-based API authentication
- Docker-based deployment

## Integration
The Cyber Security Worker retrieves network flows and anomaly results from the Cloud API, analyzes potential threats, and submits security alerts to PostgreSQL through the API.

## API Endpoints
- GET /api/flows
- GET /api/anomalies
- GET /api/security-alerts
- POST /api/security-alerts

## Deployment
Run the module using Docker Compose:

`docker compose up -d cyber-worker`

## Testing
Synthetic network traffic is used to evaluate automatic threat detection, alert submission, and duplicate prevention.

## Limitations
The module is designed for a simulated hotel network environment. Detected threats represent suspected malicious activity rather than confirmed attacks. The module provides detection and alerting, not automatic attack prevention.
