# HotelGuard-AI Deployment

## Prerequisites

- Ubuntu Server
- Docker and Docker Compose
- Python 3 and virtual environment
- Node.js and npm
- OpenSSL

## Configuration

1. Configure .env using .env.example.
2. Generate database credentials and role-specific API keys.
3. Configure TLS certificates in nginx/ssl/.
4. Configure Nginx authentication in nginx/private/.
5. Configure the network simulator Python environment.
6. Adjust the server IP address for the deployment environment.

Never commit credentials or private keys.

## Frontend Build

From the frontend directory:

    npm ci
    npm run build

The generated dist directory is served by Nginx.

## Start Services

    docker compose config --quiet
    docker compose up -d
    docker compose ps

## Automatic Startup

For installations located at /hotelGuard-AI:

    sudo cp deploy/systemd/hotelguard-network.service /etc/systemd/system/
    sudo systemctl daemon-reload
    sudo systemctl enable docker
 udo systemctl enable --now hotelguard-network

## Anomaly Demonstration

Stop continuous normal traffic:

    sudo systemctl stop hotelguard-network

Wait until the next UTC minute, then run:

    bash test-anomaly.sh

Check detection results:

    docker compose logs --tail=20 ai-worker
    docker compose logs --tail=20 cyber-worker

After detection and the next minute, resume normal traffic:

    sudo systemctl start hotelguard-network

## Shutdown

    sudo shutdown -h now

## Troubleshooting

    docker compose ps
    docker compose logs --tail=30
    systemctl status hotelguard-network
    df -h /

## Limitations

Network telemetry is synthetic.
The AI threshold is calibrated for simulation.
Deployment uses a local virtualized server.
Remote access requires Tailscale configuration.
