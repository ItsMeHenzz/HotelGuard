# HotelGuard-AI Integration Guide

## Infrastructure
- Ubuntu Server (VMware)
- Docker Compose
- PostgreSQL
- FastAPI
- Nginx HTTPS
- Prometheus and Grafana
- Tailscale VPN

## API Access
Base URL: https://breyy.tail67d2c9.ts.net
Swagger: https://breyy.tail67d2c9.ts.net/docs

## Authentication
Header: X-API-Key
Each role has a separate API Key.

## Network
GET, POST /api/devices
GET, POST /api/metrics
GET, POST /api/flows

## AI
GET /api/metrics
GET /api/flows
GET, POST /api/anomalies

## Cyber Security
GET /api/flows
GET /api/anomalies
GET, POST /api/security-alerts

## Web Deployment
GET /api/dashboard

## Cloud Admin
Full API access.

## Backup and Restore
All five database tables restored successfully.
Row counts verified.

## Deployment
Private cloud simulation using VMware.
Tailscale connection is required.
Server must remain online.
Member access and final integration testing are pending.
