CREATE TABLE IF NOT EXISTS devices (
    id SERIAL PRIMARY KEY,
    device_name VARCHAR(100) NOT NULL,
    ip_address INET UNIQUE NOT NULL,
    device_type VARCHAR(50),
    vlan_id INTEGER,
    status VARCHAR(20) DEFAULT 'online',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS network_metrics (
    id SERIAL PRIMARY KEY,
    device_id INTEGER REFERENCES devices(id),
    bandwidth_mbps DOUBLE PRECISION,
    latency_ms DOUBLE PRECISION,
    packet_loss_percent DOUBLE PRECISION,
    cpu_usage_percent DOUBLE PRECISION,
    memory_usage_percent DOUBLE PRECISION,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS network_flows (
    id SERIAL PRIMARY KEY,
    device_id INTEGER REFERENCES devices(id),
    source_ip INET NOT NULL,
    destination_ip INET NOT NULL,
    source_port INTEGER,
    destination_port INTEGER,
    protocol VARCHAR(20),
    bytes_transferred BIGINT,
    packet_count BIGINT,
    connection_count INTEGER,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS anomalies (
    id SERIAL PRIMARY KEY,
    metric_id INTEGER REFERENCES network_metrics(id),
    flow_id INTEGER REFERENCES network_flows(id),
    source_ip INET,
    anomaly_score DOUBLE PRECISION,
    is_anomaly BOOLEAN NOT NULL,
    anomaly_type VARCHAR(100),
    description TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS security_alerts (
    id SERIAL PRIMARY KEY,
    flow_id INTEGER REFERENCES network_flows(id),
    source_ip INET,
    destination_ip INET,
    alert_type VARCHAR(100) NOT NULL,
    severity VARCHAR(20),
    description TEXT,
    status VARCHAR(20) DEFAULT 'detected',
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_metrics_timestamp
ON network_metrics(timestamp);

CREATE INDEX IF NOT EXISTS idx_flows_source_ip
ON network_flows(source_ip);

CREATE INDEX IF NOT EXISTS idx_flows_timestamp
ON network_flows(timestamp);

CREATE INDEX IF NOT EXISTS idx_anomalies_timestamp
ON anomalies(timestamp);

CREATE INDEX IF NOT EXISTS idx_alerts_timestamp
ON security_alerts(timestamp);
