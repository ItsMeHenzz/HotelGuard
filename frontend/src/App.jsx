import { useState, useEffect, useCallback, useRef } from "react";


import {
  ShieldCheck,
  LayoutDashboard,
  Activity,
  Router,
  BrainCircuit,
  ShieldAlert,
  Settings,
  Bell,
  Clock,
  Gauge,
  Server,
  Lightbulb,
  RefreshCw,
  X,
  ArrowLeftRight,
  History,
  Download,
  Search,
  WifiOff,
} from "lucide-react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceDot,
} from "recharts";

import {
  getSummary,
  getLatency,
  getTraffic,
  getPacketLoss,
  getFlows,
  getDevices,
  getAlerts,
  getRecommendations,
  getHistory,
  updateAlertStatus,
} from "./api";

import "./App.css";
import "./premium.css";

// ========================================
// CONFIGURATION
// ========================================

const SOCKET_URL = "/web-api/dashboard";
const MAX_POINTS = 15;

const menus = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Network Monitoring", icon: Activity },
  { name: "Network Traffic", icon: ArrowLeftRight },
  { name: "Devices", icon: Router },
  { name: "Security Alerts", icon: ShieldAlert },
  { name: "AI Monitoring", icon: BrainCircuit },
  { name: "Cybersecurity", icon: ShieldCheck },
  { name: "History", icon: History },
  { name: "Settings", icon: Settings },
];

const defaultFilters = {
  source: "All",
  severity: "All",
  status: "All",
};

const tooltipStyle = {
  background: "#172337",
  border: "1px solid #334155",
  borderRadius: 8,
  color: "#ffffff",
};

// ========================================
// HELPER FUNCTIONS
// ========================================

function formatDate(timestamp) {
  if (!timestamp) return "—";

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) return "—";

  return (
    date.toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }) + " WIB"
  );
}

function badgeClass(value) {
  return `badge ${String(value).toLowerCase()}`;
}

function appendPoint(points, point) {
  return [
    ...points.filter(
      (item) =>
        (item.timestamp || item.time) !==
        (point.timestamp || point.time)
    ),
    point,
  ]
    .sort((a, b) =>
      String(a.timestamp || a.time).localeCompare(
        String(b.timestamp || b.time)
      )
    )
    .slice(-MAX_POINTS);
}

function upsertAlert(alerts, alert) {
  return alerts.some((item) => item.id === alert.id)
    ? alerts.map((item) =>
        item.id === alert.id ? alert : item
      )
    : [alert, ...alerts];
}

function exportCSV(filename, headers, rows) {
  function escapeCell(value) {
    let text = String(value ?? "");

    // Prevent spreadsheet formula injection
    if (
      typeof value === "string" &&
      /^[\s]*[=+\-@]/.test(text)
    ) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  }

  const csv = [headers, ...rows]
    .map((row) => row.map(escapeCell).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);

  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ========================================
// STATISTIC CARDS
// ========================================

function StatCards({ items }) {
  return (
    <section className="stats-grid">
      {items.map(
        ({ title, value, detail, icon: Icon, color }) => (
          <div className="card" key={title}>
            <div className="card-top">
              <span>{title}</span>
              <Icon size={22} className={color} />
            </div>

            <h2 className={color}>{value}</h2>

            <p>{detail}</p>
          </div>
        )
      )}
    </section>
  );
}

// ========================================
// NETWORK CHART
// ========================================

function NetworkChart({
  kind,
  data,
  anomalies = [],
  summary,
  connected,
}) {
  const configs = {
    latency: {
      title: "Router Latency",
      description: "Response time · Main Router R1",
      unit: "ms",
      color: "#38bdf8",
      current: summary.latency_ms,
    },

    throughput: {
      title: "Network Throughput",
      description: "Traffic against network capacity",
      unit: "Mbps",
      color: "#a78bfa",
      current: summary.throughput_mbps,
    },

    packet_loss: {
      title: "Packet Loss",
      description: "Percentage of lost network packets",
      unit: "%",
      color: "#f59e0b",
      current: summary.packet_loss_percent,
    },
  };

  const config = configs[kind];

  const isThroughput = kind === "throughput";
  const isPacketLoss = kind === "packet_loss";

  const domain = isThroughput
    ? [
        0,
        (max) =>
          Math.max(max, Number(summary.capacity_mbps || 0) * 1.1),
      ]
    : isPacketLoss
    ? [0, (max) => Math.max(5, max)]
    : [0, "auto"];

  return (
    <div
      className={`panel chart-panel ${
        isPacketLoss ? "full-width" : ""
      }`}
    >
      <div className="panel-header">
        <div>
          <h3>{config.title}</h3>
          <p>{config.description}</p>
        </div>

        <span className="metric-badge">
          {config.current ?? "—"} {config.unit}
        </span>
      </div>

      <ResponsiveContainer width="100%" height={270}>
        <LineChart data={data}>
          <CartesianGrid
            stroke="#263449"
            strokeDasharray="3 3"
          />

          <XAxis
            allowDuplicatedCategory={true}
            dataKey="time"
            stroke="#94a3b8"
            tick={{ fontSize: 11 }}
            minTickGap={20}
          />

          <YAxis
            stroke="#94a3b8"
            unit={` ${config.unit}`}
            width={isThroughput ? 85 : 60}
            domain={domain}
          />

          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value, name, item) => [
              `${value} ${config.unit}${item?.payload?.is_anomaly ? ` | AI score: ${Number(item.payload.anomaly_score).toFixed(6)}` : ""}`,
              config.title,
            ]}
          />

          {isThroughput && summary.capacity_mbps != null && (
            <ReferenceLine
              y={summary.capacity_mbps}
              stroke="#f59e0b"
              strokeDasharray="6 4"
              label={{
                value: `${summary.capacity_mbps} Mbps Capacity`,
                fill: "#f59e0b",
                position: "insideTopRight",
                fontSize: 11,
              }}
            />
          )}

          <Line
            type="linear"
            dataKey={kind}
            stroke={config.color}
            strokeWidth={2.8}
            dot={({ cx, cy, payload }) => Number.isFinite(cx) && Number.isFinite(cy) ? (
              <circle key={payload.id} cx={cx} cy={cy} r={payload.is_anomaly ? 6 : 3}
                fill={payload.is_anomaly ? "#ef4444" : config.color} stroke="#ffffff" strokeWidth={1} />
            ) : null}
            activeDot={({ cx, cy, payload }) => Number.isFinite(cx) && Number.isFinite(cy) ? (
              <circle cx={cx} cy={cy} r={7} fill={payload.is_anomaly ? "#ef4444" : config.color} stroke="#ffffff" />
            ) : null}
            isAnimationActive={false}
          />

          {anomalies
            .filter((anomaly) =>
              data.some(
                (point) =>
                  (point.timestamp || point.time) ===
                  (anomaly.timestamp || anomaly.time)
              )
            )
            .map((anomaly) => (
              <ReferenceDot
                key={anomaly.alert_id || anomaly.time}
                x={anomaly.time}
                y={anomaly[kind]}
                r={6}
                fill="#ef4444"
                stroke="#ffffff"
              />
            ))}
        </LineChart>
      </ResponsiveContainer>

      <div className="chart-footer">
        <span style={{ color: config.color }}>
          ● {config.title}
        </span>

        {isThroughput && summary.capacity_mbps != null && (
          <span className="orange">-- Capacity</span>
        )}

        <span className="red">● AI Anomaly</span>

        <span className={connected ? "green" : "red"}>
          ● {connected ? "LIVE" : "OFFLINE"}
        </span>
      </div>
    </div>
  );
}

// ========================================
// DEVICE TABLE
// ========================================

function DeviceTable({ devices }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h3>Network Devices</h3>
          <p>Network infrastructure monitoring</p>
        </div>

        <Server size={22} className="blue" />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Device</th>
              <th>IP Address</th>
              <th>Type</th>
              <th>Latency</th>
              <th>Throughput</th>
              <th>Packet Loss</th>
              <th>Status</th>
              <th>Last Seen</th>
            </tr>
          </thead>

          <tbody>
            {devices.map((device) => (
              <tr key={device.id}>
                <td><strong>{device.name}</strong></td>
                <td>{device.ip}</td>
                <td>{device.type}</td>
                <td>{device.latency_ms} ms</td>
                <td>{device.throughput_mbps} Mbps</td>
                <td>{device.packet_loss_percent}%</td>

                <td>
                  <span className={badgeClass(device.status)}>
                    {device.status}
                  </span>
                </td>

                <td>{formatDate(device.last_seen)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!devices.length && (
        <p className="empty-message">
          No devices available.
        </p>
      )}
    </section>
  );
}

// ========================================
// NETWORK TRAFFIC TABLE
// ========================================

function FlowTable({ flows }) {
  const [protocol, setProtocol] = useState("All");
  const [search, setSearch] = useState("");

  const records = flows?.data || [];

  const visibleFlows = records.filter((flow) => {
    const keyword = search.trim().toLowerCase();

    return (
      (protocol === "All" ||
        flow.protocol === protocol) &&
      (
        flow.source_ip.toLowerCase().includes(keyword) ||
        flow.destination_ip.toLowerCase().includes(keyword)
      )
    );
  });

  const totalConnections = visibleFlows.reduce(
    (total, flow) => total + flow.connection_count,
    0
  );

  function downloadFlows() {
    exportCSV(
      "hotelguard-network-traffic.csv",
      [
        "Timestamp",
        "Source IP",
        "Destination IP",
        "Protocol",
        "Destination Port",
        "Connection Count",
        "Throughput Mbps",
        "Status",
      ],
      visibleFlows.map((flow) => [
        flow.timestamp,
        flow.source_ip,
        flow.destination_ip,
        flow.protocol,
        flow.destination_port,
        flow.connection_count,
        flow.throughput_mbps,
        flow.status,
      ])
    );
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h3>Network Traffic Details</h3>
          <p>
            Simulated flow samples · Main Router R1
          </p>
        </div>

        <ArrowLeftRight size={23} className="purple" />
      </div>

      <div className="mini-stats">
        <div>
          <small>Visible Flows</small>
          <strong>{visibleFlows.length}</strong>
        </div>

        <div>
          <small>Sampled Connections</small>
          <strong>{totalConnections}</strong>
        </div>

        <div>
          <small>Sample Window</small>
          <strong>{flows?.window_seconds ?? "N/A"} sec</strong>
        </div>
      </div>

      <div className="filters">
        <label>
          Protocol
          <select
            value={protocol}
            onChange={(e) => setProtocol(e.target.value)}
          >
            <option>All</option>
            <option>TCP</option>
            <option>UDP</option>
            <option>ICMP</option>
          </select>
        </label>

        <label className="search-field">
          Search IP Address

          <div className="search-box">
            <Search size={17} />

            <input
              placeholder="Source or destination IP"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </label>

        <button
          className="secondary-button"
          onClick={() => {
            setProtocol("All");
            setSearch("");
          }}
        >
          Reset Filters
        </button>

        <button
          className="primary-button"
          onClick={downloadFlows}
          disabled={!visibleFlows.length}
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Source IP</th>
              <th>Destination IP</th>
              <th>Protocol</th>
              <th>Destination Port</th>
              <th>Connection Count</th>
              <th>Traffic</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {visibleFlows.map((flow) => (
              <tr key={flow.id}>
                <td className="ip-address">
                  {flow.source_ip}
                </td>

                <td className="ip-address">
                  {flow.destination_ip}
                </td>

                <td>
                  <span className="badge protocol">
                    {flow.protocol}
                  </span>
                </td>

                <td>{flow.destination_port}</td>
                <td>{flow.connection_count}</td>
                <td>{flow.throughput_mbps} Mbps</td>

                <td>
                  <span className={badgeClass(flow.status)}>
                    {flow.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!visibleFlows.length && (
        <p className="empty-message">
          No traffic matches the selected filters.
        </p>
      )}

      <p className="table-note">
        Last sample: {formatDate(flows?.timestamp)}
      </p>
    </section>
  );
}

// ========================================
// SECURITY ALERT TABLE
// ========================================

function AlertTable({
  alerts,
  fixedSource,
  filters,
  setFilters,
  changeStatus,
  busy,
  actionError,
}) {
  const visibleAlerts = alerts.filter(
    (alert) =>
      (!fixedSource || alert.source === fixedSource) &&
      (
        fixedSource ||
        filters.source === "All" ||
        alert.source === filters.source
      ) &&
      (
        filters.severity === "All" ||
        alert.severity === filters.severity
      ) &&
      (
        filters.status === "All" ||
        alert.status === filters.status
      )
  );

  function downloadAlerts() {
    exportCSV(
      "hotelguard-security-alerts.csv",
      [
        "ID",
        "Timestamp",
        "Alert",
        "Source",
        "Severity",
        "Anomaly Score",
        "Evidence",
        "Status",
      ],
      visibleAlerts.map((alert) => [
        alert.id,
        alert.timestamp || alert.created_at,
        alert.title,
        alert.source,
        alert.severity,
        alert.anomaly_score,
        alert.evidence,
        alert.status,
      ])
    );
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h3>Security Alerts</h3>
          <p>Unified AI and Cyber detection alerts</p>
        </div>

        <ShieldAlert size={23} className="red" />
      </div>

      <div className="filters">
        {!fixedSource && (
          <label>
            Source
            <select
              value={filters.source}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  source: e.target.value,
                })
              }
            >
              <option>All</option>
              <option>AI</option>
              <option>Cyber</option>
            </select>
          </label>
        )}

        <label>
          Severity
          <select
            value={filters.severity}
            onChange={(e) =>
              setFilters({
                ...filters,
                severity: e.target.value,
              })
            }
          >
            <option>All</option>
            <option>Critical</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </label>

        <label>
          Status
          <select
            value={filters.status}
            onChange={(e) =>
              setFilters({
                ...filters,
                status: e.target.value,
              })
            }
          >
            <option>All</option>
            <option>Active</option>
            <option>Acknowledged</option>
            <option>Resolved</option>
          </select>
        </label>

        <button
          className="secondary-button"
          onClick={() => setFilters({ ...defaultFilters })}
        >
          Reset Filters
        </button>

        <button
          className="primary-button"
          onClick={downloadAlerts}
          disabled={!visibleAlerts.length}
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>

      {actionError && (
        <div className="error-box">{actionError}</div>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Alert</th>
              <th>Source</th>
              <th>Severity</th>
              <th>Anomaly Score</th>
              <th>Timestamp</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {visibleAlerts.map((alert) => (
              <tr key={alert.id}>
                <td>
                  <strong>{alert.title}</strong>

                  <small className="alert-evidence">
                    {alert.evidence}
                  </small>
                </td>

                <td
                  className={
                    alert.source === "AI"
                      ? "purple"
                      : "blue"
                  }
                >
                  {alert.source}
                </td>

                <td>
                  <span className={badgeClass(alert.severity)}>
                    {alert.severity}
                  </span>
                </td>

                <td>
                  {alert.anomaly_score == null
                    ? "—"
                    : Number(alert.anomaly_score).toFixed(2)}
                </td>

                <td>
                  {formatDate(
                    alert.timestamp || alert.created_at
                  )}
                </td>

                <td>
                  <span className={badgeClass(alert.status)}>
                    {alert.status}
                  </span>
                </td>

                <td>
                  <div className="alert-actions">
                    {alert.status === "Active" && (
                      <button
                        className="ack-button"
                        disabled={true}
                        onClick={() =>
                          changeStatus(alert, "Acknowledged")
                        }
                      >
                        Acknowledge
                      </button>
                    )}

                    {alert.status !== "Resolved" && (
                      <button
                        className="resolve-button"
                        disabled={true}
                        onClick={() =>
                          changeStatus(alert, "Resolved")
                        }
                      >
                        Resolve
                      </button>
                    )}

                    {alert.status === "Resolved" && (
                      <span className="muted">Closed</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!visibleAlerts.length && (
        <p className="empty-message">
          No alerts match the selected filters.
        </p>
      )}

      <p className="table-note">
        Showing {visibleAlerts.length} alerts
      </p>
    </section>
  );
}

// ========================================
// HISTORY PAGE
// ========================================

function HistoryPage() {
  const [range, setRange] = useState("1h");
  const [type, setType] = useState("all");
  const [source, setSource] = useState("All");

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [metricLimit, setMetricLimit] = useState(100);
  const [alertLimit, setAlertLimit] = useState(100);

  const requestRef = useRef(0);

  const loadHistory = useCallback(async () => {
    const requestId = ++requestRef.current;

    try {
      setLoading(true);
      setError("");

      const filters = { type, source };

      if (range === "custom") {
        if (!from || !to) {
          setHistory(null);
          setError("Select the start and end date.");
          return;
        }

        const start = new Date(from);
        const end = new Date(to);

        if (
          Number.isNaN(start.getTime()) ||
          Number.isNaN(end.getTime()) ||
          start > end
        ) {
          setHistory(null);
          setError("Invalid date range.");
          return;
        }

        filters.from = start.toISOString();
        filters.to = end.toISOString();
      } else {
        const durations = {
          "1h": 3600000,
          "24h": 86400000,
          "7d": 604800000,
          "30d": 2592000000,
        };

        const now = Date.now();

        filters.from = new Date(
          now - durations[range]
        ).toISOString();

        filters.to = new Date(now).toISOString();
      }

      const result = await getHistory(filters);

      if (requestId === requestRef.current) {
        setHistory(result);
      }
    } catch (err) {
      console.error(err);

      if (requestId === requestRef.current) {
        setError("Unable to load monitoring history.");
      }
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }, [range, type, source, from, to]);

  useEffect(() => {
    setHistory(null);

    setMetricLimit(100);
    setAlertLimit(100);

    loadHistory();

    const timer = setInterval(loadHistory, 10000);

    return () => {
      clearInterval(timer);
      requestRef.current++;
    };
  }, [loadHistory]);

  const metrics = [...(history?.metrics || [])].reverse();

  const alerts = [...(history?.alerts || [])].sort(
    (a, b) =>
      String(b.timestamp || b.created_at).localeCompare(
        String(a.timestamp || a.created_at)
      )
  );

  function downloadMetrics() {
    exportCSV(
      "hotelguard-network-history.csv",
      [
        "Timestamp",
        "Latency ms",
        "Throughput Mbps",
        "Packet Loss %",
        "Anomaly",
        "Alert ID",
      ],
      metrics.map((item) => [
        item.timestamp,
        item.latency,
        item.throughput,
        item.packet_loss,
        item.is_anomaly == null ? "Unknown" : item.is_anomaly ? "Yes" : "No",
        item.alert_id,
      ])
    );
  }

  function downloadAlerts() {
    exportCSV(
      "hotelguard-alert-history.csv",
      [
        "Timestamp",
        "Alert",
        "Source",
        "Severity",
        "Anomaly Score",
        "Status",
      ],
      alerts.map((alert) => [
        alert.timestamp || alert.created_at,
        alert.title,
        alert.source,
        alert.severity,
        alert.anomaly_score,
        alert.status,
      ])
    );
  }

  return (
    <>
      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Monitoring History</h3>
            <p>Historical network and security records</p>
          </div>

          <History size={23} className="purple" />
        </div>

        <div className="warning-box">
          History shows only recent records returned by the Cloud dashboard API.
        </div>

        <div className="filters">
          <label>
            Date Range
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
            >
              <option value="1h">Last 1 Hour</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </label>

          <label>
            Data Type
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="all">All Records</option>
              <option value="metrics">Network Metrics</option>
              <option value="alerts">Security Alerts</option>
            </select>
          </label>

          <label>
            Alert Source
            <select
              value={source}
              disabled={type === "metrics"}
              onChange={(e) => setSource(e.target.value)}
            >
              <option>All</option>
              <option>AI</option>
              <option>Cyber</option>
            </select>
          </label>

          <button
            className="primary-button"
            onClick={loadHistory}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh History
          </button>
        </div>

        {range === "custom" && (
          <div className="filters">
            <label>
              From (local time)
              <input
                type="datetime-local"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>

            <label>
              To (local time)
              <input
                type="datetime-local"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
          </div>
        )}

        {loading && (
          <p className="muted">Updating history...</p>
        )}

        {error && (
          <div className="error-box">{error}</div>
        )}

        <div className="mini-stats">
          <div>
            <small>Metric Records</small>
            <strong>{metrics.length}</strong>
          </div>

          <div>
            <small>Security Records</small>
            <strong>{alerts.length}</strong>
          </div>

          <div>
            <small>Storage</small>
            <strong>Cloud snapshot</strong>
          </div>
        </div>

        <p className="table-note">
          Available metrics from:{" "}
          {formatDate(history?.available_from)}
        </p>
      </section>

      {type !== "alerts" && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Network Performance History</h3>
              <p>Latency, throughput and packet loss records</p>
            </div>

            <button
              className="primary-button"
              disabled={!!error || !metrics.length}
              onClick={downloadMetrics}
            >
              <Download size={16} />
              Export CSV
            </button>
          </div>

          <div className="table-wrap history-table">
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Latency</th>
                  <th>Throughput</th>
                  <th>Packet Loss</th>
                  <th>AI Detection</th>
                </tr>
              </thead>

              <tbody>
                {metrics.slice(0, metricLimit).map((item) => (
                  <tr key={item.id ?? item.timestamp}>
                    <td>{formatDate(item.timestamp)}</td>
                    <td>{item.latency} ms</td>
                    <td>{item.throughput} Mbps</td>
                    <td>{item.packet_loss}%</td>

                    <td>
                      <span
                        className={
                          item.is_anomaly
                            ? "badge high"
                            : "badge normal"
                        }
                      >
                        {item.is_anomaly == null ? "Not correlated" : item.is_anomaly ? "Anomaly" : "Normal"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!metrics.length && (
            <p className="empty-message">
              No metric records available.
            </p>
          )}

          <div className="table-footer">
            <span>
              Showing {Math.min(metricLimit, metrics.length)}
              {" "}of {metrics.length} records
            </span>

            {metricLimit < metrics.length && (
              <button
                className="secondary-button"
                onClick={() =>
                  setMetricLimit((old) => old + 100)
                }
              >
                Load More
              </button>
            )}
          </div>
        </section>
      )}

      {type !== "metrics" && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Security Alert History</h3>
              <p>Recorded AI anomalies and cyber threats</p>
            </div>

            <button
              className="primary-button"
              disabled={!!error || !alerts.length}
              onClick={downloadAlerts}
            >
              <Download size={16} />
              Export CSV
            </button>
          </div>

          <div className="table-wrap history-table">
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Alert</th>
                  <th>Source</th>
                  <th>Severity</th>
                  <th>Anomaly Score</th>
                  <th>Current Status</th>
                </tr>
              </thead>

              <tbody>
                {alerts.slice(0, alertLimit).map((alert) => (
                  <tr key={alert.id}>
                    <td>
                      {formatDate(
                        alert.timestamp || alert.created_at
                      )}
                    </td>

                    <td>{alert.title}</td>
                    <td>{alert.source}</td>

                    <td>
                      <span className={badgeClass(alert.severity)}>
                        {alert.severity}
                      </span>
                    </td>

                    <td>{alert.anomaly_score ?? "—"}</td>

                    <td>
                      <span className={badgeClass(alert.status)}>
                        {alert.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!alerts.length && (
            <p className="empty-message">
              No alert records available.
            </p>
          )}

          <div className="table-footer">
            <span>
              Showing {Math.min(alertLimit, alerts.length)}
              {" "}of {alerts.length} records
            </span>

            {alertLimit < alerts.length && (
              <button
                className="secondary-button"
                onClick={() =>
                  setAlertLimit((old) => old + 100)
                }
              >
                Load More
              </button>
            )}
          </div>
        </section>
      )}
    </>
  );
}

// ========================================
// TOAST NOTIFICATION
// ========================================

function Toast({ alert, dismiss, openAlerts }) {
  useEffect(() => {
    const timer = setTimeout(
      () => dismiss(alert.id),
      6500
    );

    return () => clearTimeout(timer);
  }, [alert.id, dismiss]);

  return (
    <div className="toast" role="status">
      <ShieldAlert size={24} className="red" />

      <div className="toast-body">
        <small>{alert.source} · New Alert</small>

        <strong>{alert.title}</strong>

        <span className={badgeClass(alert.severity)}>
          {alert.severity}
        </span>

        <p>{alert.evidence}</p>

        <button
          className="text-button"
          onClick={openAlerts}
        >
          View Security Alerts
        </button>
      </div>

      <button
        className="icon-button"
        aria-label="Dismiss notification"
        onClick={() => dismiss(alert.id)}
      >
        <X size={18} />
      </button>
    </div>
  );
}

// ========================================
// REAL-TIME DATA HANDLER
// ========================================

function applyEvent(data, event, payload) {
  if (!data) return data;

  if (event === "summary-update") {
    return {
      ...data,
      summary: {
        ...data.summary,
        ...payload,
      },
    };
  }

  if (event === "flows-update") {
    return {
      ...data,
      flows: payload,
    };
  }

  if (
    event === "new-alert" ||
    event === "alert-updated"
  ) {
    return {
      ...data,
      alerts: upsertAlert(data.alerts, payload),
    };
  }

  if (event !== "network-update") {
    return data;
  }

  const base = {
    time: payload.time,
    timestamp: payload.timestamp,
  };

  const latency = appendPoint(data.latency, {
    ...base,
    latency: payload.latency_ms,
  });

  const traffic = appendPoint(data.traffic, {
    ...base,
    throughput: payload.throughput_mbps,
  });

  const packetLoss = appendPoint(data.packetLoss, {
    ...base,
    packet_loss: payload.packet_loss_percent,
  });

  function mergeAnomalies(old, points) {
    const anomaly = payload.anomaly;

    const next = anomaly
      ? [
          ...old.filter(
            (item) => item.alert_id !== anomaly.alert_id
          ),
          anomaly,
        ]
      : old;

    return next.filter((item) =>
      points.some(
        (point) =>
          (point.timestamp || point.time) ===
          (item.timestamp || item.time)
      )
    );
  }

  return {
    ...data,

    latency,
    traffic,
    packetLoss,

    latencyAnomalies: mergeAnomalies(
      data.latencyAnomalies,
      latency
    ),

    trafficAnomalies: mergeAnomalies(
      data.trafficAnomalies,
      traffic
    ),

    packetLossAnomalies: mergeAnomalies(
      data.packetLossAnomalies,
      packetLoss
    ),

    summary: {
      ...data.summary,
      latency_ms: payload.latency_ms,
      throughput_mbps: payload.throughput_mbps,
      packet_loss_percent: payload.packet_loss_percent,
      utilization_percent: payload.utilization_percent,
      timestamp: payload.timestamp,
    },

    devices: data.devices.map((device) =>
      device.id === payload.router_id
        ? {
            ...device,
            latency_ms: payload.latency_ms,
            throughput_mbps: payload.throughput_mbps,
            packet_loss_percent: payload.packet_loss_percent,
            status: payload.device_status,
            last_seen: payload.timestamp,
          }
        : device
    ),
  };
}

// ========================================
// MAIN APPLICATION
// ========================================

function App() {
  const [page, setPage] = useState("Dashboard");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [connected, setConnected] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("");

  const [notificationsOpen, setNotificationsOpen] =
    useState(false);

  const [unread, setUnread] = useState([]);
  const [toasts, setToasts] = useState([]);

  const [filters, setFilters] = useState({
    ...defaultFilters,
  });

  const [busy, setBusy] = useState({});
  const [actionError, setActionError] = useState("");

  const seenAlerts = useRef(new Set());
  const connectedRef = useRef(false);

  const loadRef = useRef({
    generation: 0,
    pending: false,
    events: [],
  });

  // ========================================
  // LOAD ALL API DATA
  // ========================================

  const loadDashboard = useCallback(async () => {
    const state = loadRef.current;
    const generation = ++state.generation;

    state.pending = true;
    state.events = [];

    setLoading(true);
    setError("");

    try {
      const [
        summary,
        latency,
        traffic,
        packetLoss,
        flows,
        devices,
        alerts,
        recommendations,
      ] = await Promise.all([
        getSummary(),
        getLatency(),
        getTraffic(),
        getPacketLoss(),
        getFlows(),
        getDevices(),
        getAlerts(),
        getRecommendations(),
      ]);

      if (generation !== state.generation) return;

      alerts.forEach((alert) =>
        seenAlerts.current.add(alert.id)
      );

      const snapshot = {
        summary,

        latency: (latency.data || []).slice(-MAX_POINTS),
        traffic: (traffic.data || []).slice(-MAX_POINTS),

        packetLoss: (packetLoss.data || []).slice(
          -MAX_POINTS
        ),

        latencyAnomalies: latency.anomalies || [],
        trafficAnomalies: traffic.anomalies || [],

        packetLossAnomalies: packetLoss.anomalies || [],

        flows,
        devices,
        alerts,
        recommendations,
      };

      const merged = state.events.reduce(
        (current, [event, payload]) =>
          applyEvent(current, event, payload),
        snapshot
      );

      state.pending = false;
      state.events = [];

      setData(merged);
      setConnected(true);

      setLastUpdated(new Date().toISOString());
    } catch (err) {
      console.error("API Error:", err);
      setConnected(false);

      if (generation === state.generation) {
        setError(
          "Unable to connect to HotelGuard Backend."
        );
      }
    } finally {
      if (generation === state.generation) {
        state.pending = false;
        state.events = [];

        setLoading(false);
      }
    }
  }, []);

  // ========================================
  // RECEIVE REAL-TIME EVENTS
  // ========================================

  const receive = useCallback((event, payload) => {
    if (loadRef.current.pending) {
      loadRef.current.events.push([event, payload]);
    }

    setData((previous) =>
      applyEvent(previous, event, payload)
    );

    setLastUpdated(new Date().toISOString());
  }, []);

  useEffect(() => {
    const initial = setTimeout(loadDashboard, 0);

    const timer = setInterval(() => {
      loadDashboard();
    }, 5000);

    return () => { clearTimeout(initial); clearInterval(timer); };
  }, [loadDashboard]);

  const dismissToast = useCallback((id) => {
    setToasts((old) =>
      old.filter((alert) => alert.id !== id)
    );
  }, []);

  // ========================================
  // PAGE NAVIGATION
  // ========================================

  function navigate(name) {
    setPage(name);

    setFilters({ ...defaultFilters });

    setNotificationsOpen(false);
    setActionError("");
  }

  // ========================================
  // UPDATE ALERT STATUS
  // ========================================

  async function changeStatus(alert, status) {
    setBusy((old) => ({
      ...old,
      [alert.id]: true,
    }));

    setActionError("");

    try {
      const updated = await updateAlertStatus(
        alert.id,
        status
      );

      receive("alert-updated", updated);

      if (!connectedRef.current) {
        await loadDashboard();
      }
    } catch (err) {
      console.error(err);

      setActionError(
        "Failed to update alert status. Please retry."
      );
    } finally {
      setBusy((old) => ({
        ...old,
        [alert.id]: false,
      }));
    }
  }

  const summary = data?.summary;
  const alerts = data?.alerts || [];

  const activeCount = alerts.filter(
    (alert) => alert.status === "Active"
  ).length;

  const fixedSource =
    page === "AI Monitoring"
      ? "AI"
      : page === "Cybersecurity"
      ? "Cyber"
      : null;

  // ========================================
  // DASHBOARD STATISTICS
  // ========================================

  const stats = summary
    ? [
        {
          title: "Server Availability",
          value: summary.uptime === "N/A" ? "N/A" : `${summary.uptime}%`,
          detail: "Last 24h · Prometheus samples",
          icon: Clock,
          color: "green",
        },
        {
          title: "Perimeter Security",
          value: summary.perimeter_status,
          detail: "See security alerts",
          icon: ShieldCheck,
          color: summary.active_threats
            ? "red"
            : "green",
        },
        {
          title: "AI Anomaly Engine",
          value: summary.ai_status,
          detail: summary.ai_model,
          icon: BrainCircuit,
          color: "purple",
        },
        {
          title: "Router Latency",
          value: `${summary.latency_ms} ms`,
          detail: "Main Router R1",
          icon: Activity,
          color: "blue",
        },
        {
          title: "Network Throughput",
          value: `${summary.throughput_mbps} Mbps`,
          detail:
            "Capacity not configured" +
            "",
          icon: Gauge,
          color: "purple",
        },
        {
          title: "Packet Loss",
          value: `${summary.packet_loss_percent}%`,
          detail: "Lost network packets",
          icon: WifiOff,
          color: "orange",
        },
      ]
    : [];

  const securityStats = summary
    ? [
        {
          title:
            fixedSource === "AI"
              ? "AI Model"
              : "Perimeter Security",

          value:
            fixedSource === "AI"
              ? summary.ai_model
              : summary.perimeter_status,

          detail: "Reported system status",

          icon:
            fixedSource === "AI"
              ? BrainCircuit
              : ShieldCheck,

          color:
            fixedSource === "AI"
              ? "purple"
              : summary.active_threats
              ? "red"
              : "green",
        },
        {
          title:
            fixedSource === "AI"
              ? "AI Status"
              : "Open Cyber Threats",

          value:
            fixedSource === "AI"
              ? summary.ai_status
              : summary.active_threats,

          detail: "Reported detection results",
          icon: ShieldAlert,
          color: "orange",
        },
        {
          title: `Total ${fixedSource} Alerts`,

          value: alerts.filter(
            (alert) => alert.source === fixedSource
          ).length,

          detail: "Recorded alerts",
          icon: Bell,
          color: "red",
        },
      ]
    : [];

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <div className="app">
      {/* SIDEBAR */}

      <aside className="sidebar">
        <div className="brand">
          <ShieldCheck size={38} color="#38bdf8" />

          <div>
            <h2>HotelGuard</h2>
            <small>NETWORK SECURITY</small>
          </div>
        </div>

        <p className="menu-label">WORKSPACE</p>

        <nav>
          {menus.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={page === name ? "active" : ""}
              onClick={() => navigate(name)}
            >
              <Icon size={19} />
              {name}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span
            className={`dot ${
              connected ? "online" : "offline"
            }`}
          />

          {connected
            ? "Live Monitoring"
            : "Disconnected"}
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="main">
        <header className="header">
          <div>
            <small>HotelGuard / {page}</small>

            <h1>{page}</h1>

            <p>AI Network &amp; Cybersecurity Monitoring</p>
          </div>

          <div className="header-right">

   <div className="cyber-radar" aria-hidden="true">
    <div className="radar-ring ring-one" />
    <div className="radar-ring ring-two" />
    <div className="radar-ring ring-three" />

    <div className="radar-horizontal" />
    <div className="radar-vertical" />

    <div className="radar-sweep" />

    <div className="radar-point point-one" />
    <div className="radar-point point-two" />
    <div className="radar-point point-three" />

    <div className="radar-center" />
  </div>

            <button
              className="icon-button"
              disabled={loading}
              onClick={loadDashboard}
              title="Refresh Dashboard"
              aria-label="Refresh dashboard"
            >
              <RefreshCw
                size={20}
                className={loading ? "spinning" : ""}
              />
            </button>

            <div className="notification-anchor">
              <button
                className="icon-button bell-button"
                aria-label={`Notifications, ${unread.length} unread`}
                aria-expanded={notificationsOpen}
                onClick={() => {
                  if (!notificationsOpen) {
                    setUnread([]);
                  }

                  setNotificationsOpen(
                    !notificationsOpen
                  );
                }}
              >
                <Bell size={22} />

                {!!unread.length && (
                  <span className="bell-count">
                    {unread.length > 99
                      ? "99+"
                      : unread.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="notification-panel">
                  <div className="panel-header">
                    <div>
                      <h3>Notifications</h3>
                      <p>{activeCount} active alerts</p>
                    </div>

                    <button
                      className="icon-button"
                      aria-label="Close notifications"
                      onClick={() =>
                        setNotificationsOpen(false)
                      }
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="notification-list">
                    {alerts.slice(0, 8).map((alert) => (
                      <div
                        className="notification-item"
                        key={alert.id}
                      >
                        <ShieldAlert
                          size={19}
                          className="red"
                        />

                        <div>
                          <strong>{alert.title}</strong>

                          <p>
                            {alert.source} · {alert.status}
                          </p>

                          <small>
                            {formatDate(
                              alert.timestamp ||
                              alert.created_at
                            )}
                          </small>

                          <span
                            className={badgeClass(
                              alert.severity
                            )}
                          >
                            {alert.severity}
                          </span>
                        </div>
                      </div>
                    ))}

                    {!alerts.length && (
                      <p className="empty-message">
                        No notifications available.
                      </p>
                    )}
                  </div>

                  <button
                    className="text-button"
                    onClick={() =>
                      navigate("Security Alerts")
                    }
                  >
                    View All Security Alerts
                  </button>
                </div>
              )}
            </div>

            <div className="avatar">IT</div>
          </div>
        </header>

        {/* CONNECTION STATUS */}

        <div className="update-info">
          <span
            className={
              error
                ? "red"
                : loading
                ? "orange"
                : "green"
            }
          >
            API:{" "}
            {error
              ? "Error"
              : loading
              ? "Loading"
              : "Connected"}
          </span>

          <span className={connected ? "green" : "red"}>
            Polling API:{" "}
            {connected ? "Connected" : "Disconnected"}
          </span>

          <span>
            Last updated: {formatDate(lastUpdated)}
          </span>
        </div>

        {loading && !data && (
          <div className="loading-box">
            <RefreshCw className="spinning" />
            Loading dashboard...
          </div>
        )}

        {error && (
          <div className="error-box">
            <ShieldAlert size={24} />

            <div>
              <strong>Connection Error</strong>
              <p>{error}</p>
              <p>Check Cloud API connection.</p>
            </div>

            <button
              className="secondary-button"
              onClick={loadDashboard}
            >
              Retry
            </button>
          </div>
        )}

        {!connected && data && (
          <div className="warning-box">
            Live connection unavailable. Displayed data
            may be outdated. Reconnecting automatically.
          </div>
        )}

        {/* HISTORY PAGE */}

        {page === "History" && <HistoryPage />}

        {/* MAIN DASHBOARD */}

        {data && summary && (
          <>
            {page === "Dashboard" && (
              <StatCards items={stats} />
            )}

            {page === "Network Monitoring" && (
              <StatCards items={stats.slice(3)} />
            )}

            {fixedSource && (
              <StatCards items={securityStats} />
            )}

            {/* NETWORK PERFORMANCE CHARTS */}

            {[
              "Dashboard",
              "Network Monitoring",
            ].includes(page) && (
              <section className="charts-grid">
                <NetworkChart
                  kind="latency"
                  data={data.latency}
                  anomalies={data.latencyAnomalies}
                  summary={summary}
                  connected={connected}
                />

                <NetworkChart
                  kind="throughput"
                  data={data.traffic}
                  anomalies={data.trafficAnomalies}
                  summary={summary}
                  connected={connected}
                />

                <NetworkChart
                  kind="packet_loss"
                  data={data.packetLoss}
                  anomalies={data.packetLossAnomalies}
                  summary={summary}
                  connected={connected}
                />
              </section>
            )}

            {/* DEVICE STATUS */}

            {[
              "Dashboard",
              "Devices",
              "Network Monitoring",
            ].includes(page) && (
              <DeviceTable devices={data.devices} />
            )}

            {/* NETWORK TRAFFIC */}

            {[
              "Dashboard",
              "Network Traffic",
            ].includes(page) && (
              <FlowTable flows={data.flows} />
            )}

            {/* SECURITY ALERTS */}

            {[
              "Dashboard",
              "Security Alerts",
              "AI Monitoring",
              "Cybersecurity",
            ].includes(page) && (
              <AlertTable
                alerts={alerts}
                fixedSource={fixedSource}
                filters={filters}
                setFilters={setFilters}
                changeStatus={changeStatus}
                busy={busy}
                actionError={actionError}
              />
            )}

            {/* RECOMMENDATIONS */}

            {page === "Dashboard" && (
              <section className="panel">
                <div className="panel-header">
                  <div>
                    <h3>Recommendations</h3>
                    <p>Suggested actions from AI and Cyber</p>
                  </div>

                  <Lightbulb
                    size={23}
                    className="orange"
                  />
                </div>

                {data.recommendations.map((item) => (
                  <div
                    className="recommendation"
                    key={item.id}
                  >
                    {item.source === "AI" ? (
                      <BrainCircuit className="purple" />
                    ) : (
                      <ShieldAlert className="red" />
                    )}

                    <div>
                      <h4>{item.title}</h4>
                      <p>{item.description}</p>
                    </div>

                    <span className={badgeClass(item.priority)}>
                      {item.priority}
                    </span>
                  </div>
                ))}
              </section>
            )}

            {/* SETTINGS */}

            {page === "Settings" && (
              <section className="panel">
                <div className="panel-header">
                  <div>
                    <h3>System Information</h3>
                    <p>HotelGuard system configuration</p>
                  </div>

                  <Settings size={23} />
                </div>

                <div className="table-wrap">
                  <table>
                    <tbody>
                      {[
                        ["Application", "HotelGuard"],
                        ["Version", "1.2.0"],
                        ["Backend API", SOCKET_URL],
                        ["Site ID", summary.site_id],
                        ["AI Model", summary.ai_model],
                        [
                          "Network Capacity",
                          `${summary.capacity_mbps} Mbps`,
                        ],
                        [
                          "Monitored Devices",
                          data.devices.length,
                        ],
                        [
                          "REST API",
                          error
                            ? "Error"
                            : loading
                            ? "Loading"
                            : "Connected",
                        ],
                        [
                          "Polling API",
                          connected
                            ? "Connected"
                            : "Disconnected",
                        ],
                        ["Network Interval", "5 Seconds"],
                        ["Cyber Alert Interval", "Worker dependent"],
                        ["History Storage", "PostgreSQL (recent snapshot)"],
                        ["Display Timezone", "WIB (UTC+7)"],
                        ["Environment", "Simulation"],
                      ].map(([key, value]) => (
                        <tr key={key}>
                          <td>{key}</td>
                          <td>{value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}

        <footer>
          HotelGuard © 2026 — Network &amp;
          Cybersecurity Monitoring
        </footer>
      </main>

      {/* REAL-TIME NOTIFICATIONS */}

      <div className="toast-stack">
        {toasts.map((alert) => (
          <Toast
            key={alert.id}
            alert={alert}
            dismiss={dismissToast}
            openAlerts={() => {
              navigate("Security Alerts");
              dismissToast(alert.id);
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default App;





