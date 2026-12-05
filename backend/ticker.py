"""Background telemetry ticker — keeps the demo alive without MQTT or Redis.

Runs as an asyncio task inside the FastAPI event loop. Every few seconds it
advances each truck along its route, generates realistic sensor readings,
stores them, updates the cache, and broadcasts via WebSocket so the frontend
sees trucks moving, charts updating, and occasional incidents firing.

Only active when the MQTT broker is not connected (i.e. on Render / hosted
demo). When the real simulator is feeding data through MQTT this module is
never started.
"""
from __future__ import annotations

import asyncio
import logging
import math
import random
import datetime as dt

from . import processing, risk as risk_mod
from .cache import cache
from .config import settings
from .db import session_scope
from .geo import load_routes, Route
from .ingest.normalize import to_wire
from .models import Device, SensorReading, Truck, ProductBatch
from .ws import manager

log = logging.getLogger("coldchain.ticker")

TICK_INTERVAL_S = 4.0
ROUTE_CYCLE_S = 300.0


class _TruckSim:
    """Lightweight per-truck simulation state."""

    __slots__ = (
        "truck_id", "device_id", "route", "batch_id",
        "safe_max_c", "ideal_temp_c", "base_temp", "temp",
        "frac", "direction", "speed", "humidity",
        "door_open", "refrig_on", "g_force",
        "_event_cooldown",
    )

    def __init__(self, truck_id: str, device_id: str, route: Route | None,
                 batch_id: str | None, safe_max_c: float, ideal_temp_c: float):
        self.truck_id = truck_id
        self.device_id = device_id
        self.route = route
        self.batch_id = batch_id
        self.safe_max_c = safe_max_c
        self.ideal_temp_c = ideal_temp_c
        self.base_temp = ideal_temp_c + random.uniform(-0.3, 0.3)
        self.temp = self.base_temp
        self.frac = random.random()
        self.direction = 1
        self.speed = random.uniform(35.0, 55.0)
        self.humidity = 92.0
        self.door_open = False
        self.refrig_on = True
        self.g_force = 0.0
        self._event_cooldown = 0

    def tick(self, dt_s: float) -> dict:
        now = dt.datetime.now(dt.timezone.utc)

        if self.route:
            step = (dt_s / ROUTE_CYCLE_S) * self.direction
            self.frac += step
            if self.frac >= 1.0:
                self.frac = 1.0
                self.direction = -1
            elif self.frac <= 0.0:
                self.frac = 0.0
                self.direction = 1
            lat, lon = self.route.point_at(self.frac)
            self.speed = random.uniform(30.0, 55.0)
        else:
            lat = 24.99 + random.uniform(-0.002, 0.002)
            lon = 51.65 + random.uniform(-0.002, 0.002)
            self.speed = 0.0

        self.g_force = abs(random.gauss(0.05, 0.03))
        self.temp = self.base_temp + random.gauss(0, 0.15)
        self.humidity = 92.0 + random.uniform(-1.0, 1.0)

        if self._event_cooldown > 0:
            self._event_cooldown -= 1

        if self._event_cooldown == 0 and random.random() < 0.008:
            event = random.choice(["temp_spike", "door_open", "g_force"])
            self._event_cooldown = 30
            if event == "temp_spike":
                self.temp = self.safe_max_c + random.uniform(1.5, 4.0)
            elif event == "door_open":
                self.door_open = True
                self._event_cooldown = 8
            elif event == "g_force":
                self.g_force = random.uniform(1.2, 2.5)

        if self.door_open and self._event_cooldown <= 1:
            self.door_open = False

        return {
            "device_id": self.device_id,
            "truck_id": self.truck_id,
            "timestamp": now,
            "temperature_c": round(self.temp, 2),
            "humidity_pct": round(self.humidity, 1),
            "latitude": round(lat, 5),
            "longitude": round(lon, 5),
            "speed_kmh": round(self.speed, 1),
            "g_force": round(self.g_force, 3),
            "door_open": self.door_open,
            "refrigeration_on": self.refrig_on,
            "src": "ticker",
        }


class Ticker:
    def __init__(self) -> None:
        self._task: asyncio.Task | None = None
        self._trucks: list[_TruckSim] = []

    def _load(self) -> None:
        routes = load_routes()
        with session_scope() as session:
            from sqlalchemy import select
            trucks = session.execute(select(Truck)).scalars().all()
            for t in trucks:
                batch = session.get(ProductBatch, t.current_batch_id) if t.current_batch_id else None
                from .models import Product
                product = session.get(Product, batch.product_id) if batch else None
                route = routes.get(t.route_id) if t.route_id else None
                safe_max = batch.safe_max_temp_c if batch else 4.0
                ideal = product.ideal_temp_c if product else 2.5
                self._trucks.append(_TruckSim(
                    truck_id=t.id,
                    device_id=t.device_id,
                    route=route,
                    batch_id=t.current_batch_id,
                    safe_max_c=safe_max,
                    ideal_temp_c=ideal,
                ))
        log.info("ticker loaded %d trucks (%d with routes)",
                 len(self._trucks),
                 sum(1 for s in self._trucks if s.route))

    async def _loop(self) -> None:
        while True:
            for sim in self._trucks:
                try:
                    reading = sim.tick(TICK_INTERVAL_S)

                    info_safe_max = sim.safe_max_c
                    route_dist = sim.route.distance_km if sim.route else None
                    derived = processing.tracker.update(
                        reading, info_safe_max, route_dist,
                    )
                    risk = risk_mod.baseline_risk(reading, derived, info_safe_max)

                    wire = to_wire(reading)
                    cache.set_truck_state(sim.truck_id, wire, derived, risk)

                    manager.broadcast_threadsafe({
                        "event": "TRUCK_STATE_UPDATED",
                        **wire,
                        "riskScore": risk["riskScore"],
                        "riskLevel": risk["riskLevel"],
                    })

                    self._store(reading)
                except Exception:
                    log.exception("ticker error for %s", sim.truck_id)

            await asyncio.sleep(TICK_INTERVAL_S)

    def _store(self, reading: dict) -> None:
        try:
            with session_scope() as session:
                session.merge(SensorReading(
                    device_id=reading["device_id"],
                    truck_id=reading["truck_id"],
                    ts=reading["timestamp"],
                    temperature_c=reading["temperature_c"],
                    humidity_pct=reading["humidity_pct"],
                    latitude=reading["latitude"],
                    longitude=reading["longitude"],
                    speed_kmh=reading["speed_kmh"],
                    g_force=reading["g_force"],
                    door_open=reading["door_open"],
                    refrigeration_on=reading["refrigeration_on"],
                    valid=True,
                    src=reading["src"],
                ))
                session.execute(
                    Device.__table__.update()
                    .where(Device.id == reading["device_id"])
                    .values(last_seen_at=reading["timestamp"], status="online")
                )
        except Exception:
            log.debug("ticker store skipped (non-critical)")

    def start(self) -> None:
        try:
            self._load()
        except Exception:
            log.warning("ticker could not load reference data; not starting")
            return
        loop = asyncio.get_event_loop()
        self._task = loop.create_task(self._loop())
        log.info("ticker started — %d trucks ticking every %.0fs",
                 len(self._trucks), TICK_INTERVAL_S)

    def stop(self) -> None:
        if self._task:
            self._task.cancel()
            self._task = None
            log.info("ticker stopped")


ticker = Ticker()
