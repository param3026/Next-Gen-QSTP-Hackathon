"""Seed the reference tables from data/*.csv (idempotent).

Run at startup after the schema is created. The same CSVs drive the simulator
so both sides always agree on trucks, routes and batches.
"""
from __future__ import annotations

import csv
import datetime as dt
import logging
from pathlib import Path

from .config import settings
from .db import session_scope
from .models import (
    Device,
    DisruptionEvent,
    Incident,
    Inventory,
    LocalProduction,
    Product,
    ProductBatch,
    Route,
    SensorReading,
    Store,
    StrategicReserve,
    SupplyNode,
    Truck,
    Warehouse,
)

log = logging.getLogger("coldchain.seed")
DATA = Path(__file__).resolve().parent.parent / "data"

VESSEL_POSITIONS = {
    "V001": (24.9900, 51.6500, 2.1),  # MV Qatar Star — at anchor in the Gulf
    "V002": (24.9650, 51.6700, 2.4),  # MV Pearl Princess — at anchor in the Gulf
}


def _rows(name: str) -> list[dict]:
    with open(DATA / name, newline="") as fh:
        return list(csv.DictReader(fh))


def _date(value: str) -> dt.date | None:
    return dt.date.fromisoformat(value) if value else None


def _waypoints(value: str) -> list[list[float]]:
    out: list[list[float]] = []
    for pair in value.split(";"):
        lat, lon = pair.split(",")
        out.append([float(lat), float(lon)])
    return out


def seed() -> None:
    with session_scope() as session:
        for r in _rows("products.csv"):
            session.merge(Product(
                id=r["id"], name=r["name"],
                safe_min_temp_c=float(r["safe_min_temp_c"]),
                safe_max_temp_c=float(r["safe_max_temp_c"]),
                ideal_temp_c=float(r["ideal_temp_c"]),
                initial_shelf_life_hours=float(r["initial_shelf_life_hours"]),
                value_per_kg=float(r["value_per_kg"]),
                activation_energy_j_mol=float(r.get("activation_energy_j_mol") or 80000.0),
                humidity_limit_pct=float(r.get("humidity_limit_pct") or 90.0),
            ))
        session.flush()

        for r in _rows("warehouses.csv"):
            session.merge(Warehouse(
                id=r["id"], name=r["name"], latitude=float(r["latitude"]),
                longitude=float(r["longitude"]), capacity_kg=float(r["capacity_kg"]),
                available_capacity_kg=float(r["available_capacity_kg"]),
                min_temp_c=float(r["min_temp_c"]), max_temp_c=float(r["max_temp_c"]),
            ))
        session.flush()

        for r in _rows("stores.csv"):
            session.merge(Store(
                id=r["id"], name=r["name"], latitude=float(r["latitude"]),
                longitude=float(r["longitude"]), capacity_kg=float(r["capacity_kg"]),
            ))

        for r in _rows("routes.csv"):
            session.merge(Route(
                id=r["id"], name=r["name"], origin=r["origin"],
                destination=r["destination"], waypoints=_waypoints(r["waypoints"]),
                distance_km=float(r["distance_km"]), duration_min=float(r["duration_min"]),
            ))
        session.flush()

        for r in _rows("product_batches.csv"):
            session.merge(ProductBatch(
                id=r["id"], product_id=r["product_id"], quantity_kg=float(r["quantity_kg"]),
                production_date=_date(r["production_date"]), expiry_date=_date(r["expiry_date"]),
                safe_min_temp_c=float(r["safe_min_temp_c"]),
                safe_max_temp_c=float(r["safe_max_temp_c"]),
                initial_shelf_life_hours=float(r["initial_shelf_life_hours"]),
                warehouse_id=r["warehouse_id"] or None,
            ))
        session.flush()

        for r in _rows("trucks.csv"):
            session.merge(Truck(
                id=r["id"], name=r["name"], device_id=r["device_id"],
                vehicle_type=r.get("vehicle_type") or "truck",
                route_id=r["route_id"] or None,
                current_batch_id=r["current_batch_id"] or None,
                status="active",
            ))
        # Devices reference trucks, so the truck rows must exist first. Without
        # this flush SQLAlchemy may batch the two inserts out of order, which
        # PostgreSQL (unlike default SQLite) rejects with a foreign-key error.
        session.flush()
        for r in _rows("trucks.csv"):
            session.merge(Device(
                id=r["device_id"], truck_id=r["id"], kind="dht_gps", status="offline",
            ))

        session.flush()
        if settings.embedded_sim:
            for row in _rows("demo_incidents.csv"):
                if session.get(Incident, row["id"]) is None:
                    opened = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=int(row["days_ago"]))
                    session.add(Incident(
                        id=row["id"], truck_id=row["truck_id"], batch_id=row["batch_id"],
                        type=row["type"], severity=row["severity"], status="RESOLVED",
                        message=row["message"], created_at=opened,
                        updated_at=opened + dt.timedelta(minutes=int(row["duration_minutes"])),
                    ))

        # Seed a 2-hour telemetry history for all vehicles so charts show data.
        # Raw SQL avoids SQLAlchemy 2.x composite-PK / DateTime sentinel issues on SQLite.
        # Uses fixed timestamps (epoch-based) to avoid PK collisions with live simulator data.
        import random
        from sqlalchemy import text
        rng = random.Random(42)
        seed_base = dt.datetime(2026, 1, 1, tzinfo=dt.timezone.utc)
        is_pg = "postgresql" in str(session.bind.url) if session.bind else False
        for truck_id, (lat, lon, base_temp) in VESSEL_POSITIONS.items():
            dev_id = f"VESSEL-{truck_id}"
            session.execute(text(
                "DELETE FROM sensor_readings WHERE truck_id = :tid AND src = 'seed'"
            ), {"tid": truck_id})
            for i in range(24):
                ts = seed_base + dt.timedelta(minutes=5 * i)
                temp = round(base_temp + rng.uniform(-0.3, 0.3), 1)
                hum = round(85.0 + rng.uniform(-2, 2), 1)
                drift_lat = lat + rng.uniform(-0.001, 0.001)
                drift_lon = lon + rng.uniform(-0.001, 0.001)
                q = """
                    INSERT INTO sensor_readings
                      (device_id, truck_id, ts, temperature_c, humidity_pct,
                       latitude, longitude, speed_kmh, g_force, door_open,
                       refrigeration_on, valid, src)
                    VALUES (:did, :tid, :ts, :temp, :hum,
                            :lat, :lon, 0.0, 0.0, FALSE,
                            TRUE, TRUE, 'seed')
                """
                if is_pg:
                    q += " ON CONFLICT DO NOTHING"
                session.execute(text(q), {"did": dev_id, "tid": truck_id,
                       "ts": ts.strftime("%Y-%m-%d %H:%M:%S"),
                       "temp": temp, "hum": hum,
                       "lat": round(drift_lat, 6), "lon": round(drift_lon, 6)})

        TRUCK_SEEDS = {
            "T101": {"dev": "TRUCK-T101", "temp": 2.5, "hum": 78.0, "speed": 45.0,
                     "waypoints": [(25.236, 51.472), (25.35, 51.48), (25.50, 51.47), (25.68, 51.50)]},
            "T102": {"dev": "TRUCK-T102", "temp": 3.2, "hum": 74.0, "speed": 38.0,
                     "waypoints": [(25.007, 51.607), (25.10, 51.58), (25.20, 51.52), (25.236, 51.472)]},
            "T103": {"dev": "TRUCK-T103", "temp": 2.8, "hum": 80.0, "speed": 42.0,
                     "waypoints": [(25.236, 51.472), (25.25, 51.53), (25.20, 51.58), (25.17, 51.60)]},
            "T104": {"dev": "TRUCK-T104", "temp": 3.0, "hum": 76.0, "speed": 50.0,
                     "waypoints": [(25.236, 51.472), (25.30, 51.51), (25.37, 51.50), (25.43, 51.49)]},
        }
        for truck_id, cfg in TRUCK_SEEDS.items():
            session.execute(text(
                "DELETE FROM sensor_readings WHERE truck_id = :tid AND src = 'seed'"
            ), {"tid": truck_id})
            wps = cfg["waypoints"]
            for i in range(24):
                ts = seed_base + dt.timedelta(minutes=5 * i)
                frac = i / 23.0
                wp_idx = min(int(frac * (len(wps) - 1)), len(wps) - 2)
                wp_frac = frac * (len(wps) - 1) - wp_idx
                lat = round(wps[wp_idx][0] + (wps[wp_idx + 1][0] - wps[wp_idx][0]) * wp_frac, 6)
                lon = round(wps[wp_idx][1] + (wps[wp_idx + 1][1] - wps[wp_idx][1]) * wp_frac, 6)
                temp = round(cfg["temp"] + rng.uniform(-0.4, 0.4), 1)
                hum = round(cfg["hum"] + rng.uniform(-2, 2), 1)
                spd = round(cfg["speed"] + rng.uniform(-5, 5), 1)
                q = """
                    INSERT INTO sensor_readings
                      (device_id, truck_id, ts, temperature_c, humidity_pct,
                       latitude, longitude, speed_kmh, g_force, door_open,
                       refrigeration_on, valid, src)
                    VALUES (:did, :tid, :ts, :temp, :hum,
                            :lat, :lon, :spd, :gf, FALSE,
                            TRUE, TRUE, 'seed')
                """
                if is_pg:
                    q += " ON CONFLICT DO NOTHING"
                session.execute(text(q), {"did": cfg["dev"], "tid": truck_id,
                       "ts": ts.strftime("%Y-%m-%d %H:%M:%S"),
                       "temp": temp, "hum": hum,
                       "lat": lat, "lon": lon, "spd": spd,
                       "gf": round(rng.uniform(0.1, 0.3), 2)})

        for r in _rows("inventory.csv"):
            session.merge(Inventory(
                id=r["id"], batch_id=r["batch_id"], location_type=r["location_type"],
                location_id=r["location_id"], quantity_kg=float(r["quantity_kg"]),
                expiry_date=_date(r["expiry_date"]), status=r["status"],
            ))
        # ── Shock-to-Shelf supply resilience tables ──────────────────────────
        for r in _rows("supply_nodes.csv"):
            session.merge(SupplyNode(
                node_id=r["node_id"], name=r["name"], node_type=r["node_type"],
                country=r["country"], lat=float(r["lat"]), lon=float(r["lon"]),
                chilled_capacity_kg=float(r["chilled_capacity_kg"]),
                available_capacity_kg=float(r["available_capacity_kg"]),
                min_temp_c=float(r["min_temp_c"]), max_temp_c=float(r["max_temp_c"]),
                backup_power_hours=float(r["backup_power_hours"]),
                provenance=r.get("provenance", "SYNTHETIC"),
            ))
        session.flush()

        for r in _rows("strategic_reserves.csv"):
            session.merge(StrategicReserve(
                reserve_id=r["reserve_id"], node_id=r["node_id"],
                product_id=r["product_id"], on_hand_kg=float(r["on_hand_kg"]),
                daily_demand_kg=float(r["daily_demand_kg"]),
                days_of_cover=float(r["days_of_cover"]),
                critical_threshold_days=float(r["critical_threshold_days"]),
                release_lead_time_hours=float(r["release_lead_time_hours"]),
                approval_authority=r["approval_authority"],
                provenance=r.get("provenance", "SYNTHETIC"),
            ))

        for r in _rows("local_production.csv"):
            session.merge(LocalProduction(
                producer_id=r["producer_id"], node_id=r["node_id"],
                product_id=r["product_id"],
                baseline_daily_kg=float(r["baseline_daily_kg"]),
                surge_capacity_daily_kg=float(r["surge_capacity_daily_kg"]),
                ramp_up_hours=float(r["ramp_up_hours"]),
                unit_cost_qar_kg=float(r["unit_cost_qar_kg"]),
                provenance=r.get("provenance", "SYNTHETIC"),
            ))

        for r in _rows("disruption_events.csv"):
            session.merge(DisruptionEvent(
                event_id=r["event_id"], title=r["title"],
                event_type=r["event_type"], region=r["region"],
                affected_node_id=r.get("affected_node_id") or None,
                severity_0_100=int(r["severity_0_100"]),
                confidence_0_1=float(r["confidence_0_1"]),
                p50_delay_hours=float(r["p50_delay_hours"]),
                p90_delay_hours=float(r["p90_delay_hours"]),
                ambient_temp_c=float(r["ambient_temp_c"]),
                status=r["status"], source_url=r.get("source_url") or None,
                provenance=r.get("provenance", "SYNTHETIC"),
            ))

    log.info("reference tables seeded from %s", DATA)
