from fastapi.openapi.utils import get_openapi

import secrets
from fastapi import Request
from fastapi.responses import JSONResponse

import os
import psycopg2

from psycopg2 import sql
from psycopg2.extras import RealDictCursor
from contextlib import closing
from fastapi import FastAPI, HTTPException, Query

from schemas import (
    Device,
    NetworkMetric,
    NetworkFlow,
    Anomaly,
    SecurityAlert
)

app = FastAPI(
    title="HotelGuard AI API",
    description="Hotel Network Monitoring System",
    version="1.0.0"
)

ROLE_KEYS = {
    "admin": os.getenv("API_KEY"),
    "network": os.getenv("API_KEY_NETWORK"),
    "ai": os.getenv("API_KEY_AI"),
    "cyber": os.getenv("API_KEY_CYBER"),
    "web": os.getenv("API_KEY_WEB"),
}

if not all(ROLE_KEYS.values()):
    raise RuntimeError("Missing API Key configuration")

if len(set(ROLE_KEYS.values())) != len(ROLE_KEYS):
    raise RuntimeError("API Keys must be unique")

PERMISSIONS = {
    "network": {
        "/api/devices": ["GET", "POST"],
        "/api/metrics": ["GET", "POST"],
        "/api/flows": ["GET", "POST"],
    },
    "ai": {
        "/api/metrics": ["GET"],
        "/api/flows": ["GET"],
        "/api/anomalies": ["GET", "POST"],
    },
    "cyber": {
        "/api/flows": ["GET"],
        "/api/anomalies": ["GET"],
        "/api/security-alerts": ["GET", "POST"],
    },
   

 "web": {
        "/api/dashboard": ["GET"],
    },
}

@app.middleware("http")
async def verify_api_key(request: Request, call_next):
    path = request.url.path

    if path == "/api" or path.startswith("/api/"):
        key = request.headers.get("X-API-Key", "")
        role = None

        for name, value in ROLE_KEYS.items():
            if secrets.compare_digest(
                key.encode(), value.encode()
            ):
                role = name

        if role is None:
            return JSONResponse(
                status_code=401,
                content={"detail": "Invalid or missing API Key"}
            )

        if role != "admin":
            methods = PERMISSIONS.get(role, {}).get(path, [])
            if request.method not in methods:
                return JSONResponse(
                    status_code=403,
                    content={"detail": "Access denied for this role"}
                )

    return await call_next(request)


# DATABASE CONNECTION

def get_db_connection():
    return psycopg2.connect(
        host=os.getenv("DB_HOST", "postgres"),
        port=5432,
        database=os.getenv("POSTGRES_DB"),
        user=os.getenv("POSTGRES_USER"),
        password=os.getenv("POSTGRES_PASSWORD"),
        connect_timeout=5
    )


def execute_query(query, params=None):
    try:
        with closing(get_db_connection()) as conn:
            with conn:
                with conn.cursor(
                    cursor_factory=RealDictCursor
                ) as cursor:
                    cursor.execute(query, params)

                    if cursor.description:
                        return cursor.fetchall()

    except psycopg2.errors.UniqueViolation:
        raise HTTPException(
            status_code=409,
            detail="Data already exists"
        )

    except psycopg2.errors.ForeignKeyViolation:
        raise HTTPException(
            status_code=400,
            detail="Referenced ID does not exist"
        )

    except psycopg2.Error:
        raise HTTPException(
            status_code=503,
            detail="Database operation failed"
        )


def insert_data(table, data):
    values = data.model_dump(
        mode="json",
        exclude_none=True
    )

    columns = list(values.keys())

    query = sql.SQL(
        "INSERT INTO {} ({}) VALUES ({}) RETURNING *"
    ).format(
        sql.Identifier(table),
        sql.SQL(", ").join(
            map(sql.Identifier, columns)
        ),
        sql.SQL(", ").join(
            sql.Placeholder() for _ in columns
        )
    )

    result = execute_query(
        query,
       tuple(values.values())
    )

    return result[0]


def get_data(table, limit, offset=0):
    query = sql.SQL(
        "SELECT * FROM {} ORDER BY id DESC LIMIT %s OFFSET %s"
    ).format(sql.Identifier(table))

    return execute_query(query, (limit, offset))

# SYSTEM API

@app.get("/", tags=["System"])
def home():
    return {
        "project": "HotelGuard AI",
        "message": "Backend API is running",
        "status": "online"
    }


@app.get("/health", tags=["System"])
def health_check():
    execute_query("SELECT 1")

    return {
        "api": "online",
        "database": "connected",
        "status": "healthy"
    }


# NETWORK DEVICES

@app.post(
    "/api/devices",
    tags=["Network"],
    status_code=201
)
def create_device(data: Device):
    return insert_data("devices", data)


@app.get("/api/devices", tags=["Network"])
def get_devices(
    limit: int = Query(100, ge=1, le=1000)
):
    return get_data("devices", limit)


# NETWORK METRICS

@app.post(
    "/api/metrics",
    tags=["Network"],
    status_code=201
)
def create_metric(data: NetworkMetric):
    return insert_data("network_metrics", data)


@app.get("/api/metrics", tags=["Network"])
def get_metrics(
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0)
):
    return get_data("network_metrics", limit, offset)

# NETWORK FLOWS

@app.post(
    "/api/flows",
    tags=["Network"],
    status_code=201
)
def create_flow(data: NetworkFlow):
    return insert_data("network_flows", data)


@app.get("/api/flows", tags=["Network"])
def get_flows(
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0)
):
    return get_data("network_flows", limit, offset)

# AI ANOMALY DETECTION

@app.post(
    "/api/anomalies",
    tags=["AI"],
    status_code=201
)
def create_anomaly(data: Anomaly):
    return insert_data("anomalies", data)


@app.get("/api/anomalies", tags=["AI"])
def get_anomalies(
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0)
):
    return get_data("anomalies", limit, offset)

@app.post(
    "/api/security-alerts",
    tags=["Cyber Security"],
    status_code=201
)
def create_security_alert(data: SecurityAlert):
    return insert_data("security_alerts", data)


@app.get(
    "/api/security-alerts",
    tags=["Cyber Security"]
)
def get_security_alerts(
    limit: int = Query(100, ge=1, le=1000)
):
    return get_data("security_alerts", limit)


# WEB DASHBOARD


def get_server_availability():
    import json
    from urllib.request import urlopen
    from urllib.parse import urlencode

    query = 'avg_over_time(up{job="node-exporter"}[24h])*100'
    url = "http://prometheus:9090/api/v1/query?" + urlencode({"query": query})

    try:
        with urlopen(url, timeout=2) as response:
            data = json.load(response)
        result = data["data"]["result"]
        return round(float(result[0]["value"][1]), 2) if result else None
    except Exception:
        return None

@app.get("/api/dashboard", tags=["Dashboard"])
def dashboard():
    result = execute_query("""
        SELECT
            (SELECT COUNT(*) FROM devices)
                AS total_devices,

            (SELECT COUNT(*) FROM devices
             WHERE status = 'online')
                AS online_devices,

            (SELECT COUNT(*) FROM devices
             WHERE status = 'offline')
                AS offline_devices,

            (SELECT COUNT(*) FROM network_metrics)
                AS total_metrics,

            (SELECT COUNT(*) FROM network_flows)
                AS total_flows,
            (SELECT COUNT(*) FROM anomalies
             WHERE is_anomaly = TRUE)
                AS total_anomalies,

            (SELECT COUNT(*) FROM security_alerts)
                AS total_security_alerts
    """)

    return {
        "project": "HotelGuard AI",
        "server_status": "online",
        "summary": result[0],
        "server_availability": get_server_availability(),
        "devices": get_data("devices", 100),
        "latest_flows": get_data("network_flows", 100),
        "latest_metrics": get_data(
            "network_metrics", 10
        ),
        "latest_anomalies": get_data(
            "anomalies", 10
        ),
        "latest_security_alerts": get_data(
            "security_alerts", 10
        )
    }

def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema

    schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes
    )

    schema.setdefault("components", {})
    schema["components"].setdefault("securitySchemes", {})
    schema["components"]["securitySchemes"]["ApiKeyAuth"] = {
        "type": "apiKey",
        "in": "header",
        "name": "X-API-Key"
    }

    for path, methods in schema["paths"].items():
        if path.startswith("/api/"):
            for method, operation in methods.items():
                if method in ("get", "post", "put", "patch", "delete"):
                    operation["security"] = [{"ApiKeyAuth": []}]

    app.openapi_schema = schema
    return schema


app.openapi = custom_openapi
