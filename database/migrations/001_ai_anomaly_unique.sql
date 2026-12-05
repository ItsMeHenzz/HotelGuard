CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_anomaly_flow
ON anomalies(flow_id)
WHERE flow_id IS NOT NULL
AND anomaly_type = 'Network Anomaly';
