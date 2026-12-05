CREATE UNIQUE INDEX IF NOT EXISTS uq_security_alert_flow_type
ON security_alerts (flow_id, alert_type)
WHERE flow_id IS NOT NULL;
