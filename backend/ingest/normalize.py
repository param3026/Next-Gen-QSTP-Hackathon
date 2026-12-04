"""Normalization: one canonical reading, whatever the publisher sent.

Output keys are snake_case and match the ``sensor_readings`` columns; the
API layer turns them back into the camelCase wire contract.

HISN hardware publishes to hisn/+/telemetry. Supported payload schemas:
  - Standard: coldchain/trucks/+/telemetry  (camelCase, simulator + firmware v2)
  - Legacy:   coldguard/+/telemetry         (NodeMCU TRK-07: air_c, hum_pct, etc.)

A sensor value of -127 or a staleness gap > CC_SENSOR_STALENESS_MINUTES marks
the reading as SENSOR_FAULT. The freshness clock is paused for affected batches.
"""
from __future__ import annotations

import datetime as dt

from ..config import settings
from ..schemas import TelemetryIn

SENSOR_FAULT = "SENSOR_FAULT"


def _is_fault(value: float | None) -> bool:
    return value is None or abs(value - settings.sensor_fault_value) < 0.01


def normalize_legacy(raw: dict, truck_id: str) -> dict:
    """Normalize a hardware telemetry payload (NodeMCU TRK-07 format).

    Field mapping: air_c→temperatureC, hum_pct→humidityPct, lid→doorOpen.
    Sensor faults (-127 or missing) set sensor_status=SENSOR_FAULT.
    """
    now = dt.datetime.now(dt.timezone.utc)
    temp_raw = raw.get("air_c")
    hum_raw = raw.get("hum_pct")
    fault = _is_fault(temp_raw) or _is_fault(hum_raw)

    # TRK-07 may not carry GPS — default to None so the pipeline can tolerate it.
    return {
        "device_id": raw.get("device_id") or raw.get("deviceId") or f"hw-{truck_id}",
        "truck_id": truck_id,
        "timestamp": now,
        "temperature_c": None if _is_fault(temp_raw) else float(temp_raw),
        "humidity_pct": None if _is_fault(hum_raw) else float(hum_raw),
        "latitude": raw.get("lat"),
        "longitude": raw.get("lon"),
        "speed_kmh": raw.get("speed_kmh") or 0.0,
        "g_force": raw.get("g_force") or 0.0,
        "door_open": bool(raw.get("lid") or raw.get("door_open") or False),
        "refrigeration_on": bool(raw.get("refrig", True)),
        "sensor_status": SENSOR_FAULT if fault else "ok",
        "src": "hw",
    }


def normalize(model: TelemetryIn, truck_id: str) -> dict:
    ts = model.timestamp
    if ts.tzinfo is None:
        ts = ts.replace(tzinfo=dt.timezone.utc)
    ts = ts.astimezone(dt.timezone.utc)
    temp = float(model.temperatureC)
    fault = _is_fault(temp)
    return {
        "device_id": model.deviceId,
        "truck_id": truck_id,
        "timestamp": ts,
        "temperature_c": None if fault else temp,
        "humidity_pct": float(model.humidityPct),
        "latitude": float(model.latitude),
        "longitude": float(model.longitude),
        "speed_kmh": float(model.speedKmh),
        "g_force": float(model.gForce),
        "door_open": bool(model.doorOpen),
        "refrigeration_on": bool(model.refrigerationOn),
        "sensor_status": SENSOR_FAULT if fault else "ok",
        "src": "sim",
    }


def to_wire(reading: dict) -> dict:
    """Normalized reading -> camelCase wire payload (API and WebSocket)."""
    ts = reading["timestamp"]
    if isinstance(ts, dt.datetime):
        ts = ts.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {
        "truckId": reading["truck_id"],
        "timestamp": ts,
        "temperatureC": reading["temperature_c"],
        "humidityPct": reading["humidity_pct"],
        "latitude": reading["latitude"],
        "longitude": reading["longitude"],
        "speedKmh": reading["speed_kmh"],
        "gForce": reading["g_force"],
        "doorOpen": reading["door_open"],
        "refrigerationOn": reading["refrigeration_on"],
    }