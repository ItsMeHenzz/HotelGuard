
from pydantic import BaseModel, Field, IPvAnyAddress
from datetime import datetime
from typing import Optional, Literal


class Device(BaseModel):
    device_name: str = Field(min_length=1, max_length=100)
    ip_address: IPvAnyAddress
    device_type: str = Field(default="Router", max_length=50)
    vlan_id: Optional[int] = Field(default=None, ge=1, le=4094)
    status: Literal["online", "offline"] = "online"


class NetworkMetric(BaseModel):
    device_id: int = Field(gt=0)
    bandwidth_mbps: float = Field(ge=0)
    latency_ms: float = Field(ge=0)
    packet_loss_percent: float = Field(ge=0, le=100)
    cpu_usage_percent: Optional[float] = Field(
        default=None, ge=0, le=100
    )
    memory_usage_percent: Optional[float] = Field(
        default=None, ge=0, le=100
    )
    timestamp: Optional[datetime] = None


class NetworkFlow(BaseModel):
    device_id: Optional[int] = Field(default=None, gt=0)
    source_ip: IPvAnyAddress
    destination_ip: IPvAnyAddress
    source_port: Optional[int] = Field(default=None, ge=0, le=65535
    )
    destination_port: Optional[int] = Field(
        default=None, ge=0, le=65535
    )
    protocol: str = Field(default="TCP", max_length=20)
    bytes_transferred: int = Field(default=0, ge=0)
    packet_count: int = Field(default=0, ge=0)
    connection_count: int = Field(default=0, ge=0)
    timestamp: Optional[datetime] = None


class Anomaly(BaseModel):
    metric_id: Optional[int] = Field(default=None, gt=0)
    flow_id: Optional[int] = Field(default=None, gt=0)
    source_ip: Optional[IPvAnyAddress] = None
    anomaly_score: float
    is_anomaly: bool
    anomaly_type: str = Field(
        default="Unknown", max_length=100
    )
    description: str = ""
    timestamp: Optional[datetime] = None


class SecurityAlert(BaseModel):
    flow_id: Optional[int] = Field(default=None, gt=0)
    source_ip: Optional[IPvAnyAddress] = None
    destination_ip: Optional[IPvAnyAddress] = None
    alert_type: str = Field(min_length=1, max_length=100)
    severity: Literal["low", "medium", "high", "critical"]
    description: str = ""
    status: str = Field(default="detected", max_length=20)
    timestamp: Optional[datetime] = None
