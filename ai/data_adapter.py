import pandas as pd
from api_client import get_data


def build_features():
    metrics = pd.DataFrame(get_data("/api/metrics"))
    flows = pd.DataFrame(get_data("/api/flows"))

    if metrics.empty or flows.empty:
        return pd.DataFrame()

    for df in [metrics, flows]:
        df["timestamp"] = pd.to_datetime(
            df["timestamp"], utc=True, format="mixed"
        )
        df["minute"] = df["timestamp"].dt.floor("min")

    metric_summary = metrics.groupby(
        ["device_id", "minute"], as_index=False
    ).agg(
        latency_ms=("latency_ms", "mean"),
        packet_loss_percent=("packet_loss_percent", "mean")
    )

    flow_summary = flows.groupby(
        ["device_id", "minute", "source_ip",
         "destination_ip"], as_index=False
    ).agg(
        bytes_transferred=("bytes_transferred", "sum"),
        connection_count=("connection_count", "sum"),
        flow_id=("id", "max")
    )

    flow_summary["bandwidth_mbps"] = (
        flow_summary["bytes_transferred"] * 8 / 60000000
)

    data = flow_summary.merge(
        metric_summary,
        on=["device_id", "minute"],
        how="inner"
    )

    return data


if __name__ == "__main__":
    data = build_features()

    print("=== DATA ADAPTER TEST ===")
    print("Total samples:", len(data))

    if not data.empty:
        print(data.to_string(index=False))
    else:
        print("No matching metrics and flows.")

    print("=== TEST COMPLETE ===")
