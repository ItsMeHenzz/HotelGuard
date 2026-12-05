let pending;
function getCloudDashboard() {
  if (!pending) pending = fetchDashboard().finally(() => { pending = null; });
  return pending;
}
async function fetchDashboard() {
  const response = await fetch("/web-api/dashboard", {
    credentials: "same-origin",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Cloud API Error: ${response.status}`);
  }

  return response.json();
}

function matchedAnomaly(d, m) {
  return (d.latest_anomalies || []).find(a => {
    if (a.is_anomaly !== true) return false;
    if (a.metric_id != null) return String(a.metric_id) === String(m.id);
    const f = (d.latest_flows || []).find(f => String(f.id) === String(a.flow_id));
    return f && f.device_id != null && String(f.device_id) === String(m.device_id)
      && Number.isFinite(Date.parse(f.timestamp)) && Date.parse(f.timestamp) === Date.parse(m.timestamp);
  });
}
const points = d => [...(d.latest_metrics || [])]
  .reverse()
  .map(m => ({
    id: m.id,
    anomaly_score: matchedAnomaly(d, m)?.anomaly_score ?? null,
    is_anomaly: Boolean(matchedAnomaly(d, m)),
    timestamp: m.timestamp,
    time: new Date(m.timestamp).toLocaleString("id-ID", {timeZone:"Asia/Jakarta"}),
    latency: Number(m.latency_ms),
    throughput: Number(m.bandwidth_mbps),
    packet_loss: Number(m.packet_loss_percent),
  }));

export async function getSummary() {
  const d = await getCloudDashboard();
  const m = d.latest_metrics?.[0] || {};

  return {
    ...d.summary,
    server_status: d.server_status,
    latency_ms: m.latency_ms,
    throughput_mbps: m.bandwidth_mbps,
    packet_loss_percent: m.packet_loss_percent,
    capacity_mbps: null,
uptime: d.server_availability ?? "N/A",
perimeter_status: Number(d.summary?.total_security_alerts || 0) > 0 ? "Threats Recorded" : "No Threats Recorded",
active_threats: "N/A",
ai_status: `${d.summary?.total_anomalies ?? 0} Anomalies`,
ai_model: "Isolation Forest",
  };
}

export const getLatency = async () => ({
  data: points(await getCloudDashboard()),
  anomalies: [],
});

export const getTraffic = async () => ({
  data: points(await getCloudDashboard()),
  anomalies: [],
});

export const getPacketLoss = async () => ({
  data: points(await getCloudDashboard()),
  anomalies: [],
});

export async function getDevices() {
  const d = await getCloudDashboard();

  return (d.devices || []).map(device => {
    const m = d.latest_metrics?.find(
      x => x.device_id === device.id
    ) || {};

    return {
      ...device,
      ip: device.ip_address || device.ip,
      type: device.device_type || device.type,
      latency_ms: m.latency_ms ?? "—",
      throughput_mbps: m.bandwidth_mbps ?? "—",
      packet_loss_percent: m.packet_loss_percent ?? "—",
      last_seen: m.timestamp,
    };
  });
}

export async function getFlows() {
  const d = await getCloudDashboard();

  return {
    timestamp: d.latest_flows?.[0]?.timestamp,
    data: (d.latest_flows || []).map(f => ({
      ...f,
      source_ip: String(f.source_ip ?? ""),
      destination_ip: String(f.destination_ip ?? ""),
      connection_count: Number(f.connection_count ?? 0),
      throughput_mbps: f.throughput_mbps ?? "—",
      status: "Recorded",
    })),
  };
}

export async function getAlerts() {
  const d = await getCloudDashboard();

  return [
    ...(d.latest_anomalies || []).map(a => ({
      ...a,
      id: `AI-${a.id}`,
      source: "AI",
      title: a.anomaly_type || "AI Anomaly",
      anomaly_score: a.anomaly_score ?? a.score,
      evidence: String(a.description || a.message || ""),
      severity: a.severity || "Unclassified",
      status: a.status || "Detected",
    })),

    ...(d.latest_security_alerts || []).map(a => ({
      ...a,
      id: `CYBER-${a.id}`,
      source: "Cyber",
      title: a.alert_type || "Security Alert",
      evidence: String(a.description || a.message || ""),
      severity: a.severity || "Unclassified",
      status: a.status || "Detected",
    })),
  ].map(a => ({
    ...a,
    severity: String(a.severity).replace(
      /^./, c => c.toUpperCase()
    ),
  }));
}

export const getRecommendations = async () => [];

export async function getHistory(filters = {}) {
  const d = await getCloudDashboard();
  const inRange = t => { const n = Date.parse(t); return Number.isFinite(n) && (!filters.from || n >= Date.parse(filters.from)) && (!filters.to || n <= Date.parse(filters.to)); };
  const metrics = points(d).filter(m => inRange(m.timestamp));
  const alerts = (await getAlerts()).filter(a => inRange(a.timestamp || a.created_at) && (!filters.source || filters.source === "All" || a.source === filters.source));
  return {metrics: filters.type === "alerts" ? [] : metrics, alerts: filters.type === "metrics" ? [] : alerts, available_from: metrics[0]?.timestamp};
}

export async function updateAlertStatus() {
  throw new Error("Dashboard is read-only");
}

