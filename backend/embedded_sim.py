"""Run the fleet simulator against the same ingestion pipeline used by MQTT."""
import asyncio
import logging
import random
import time
from importlib import import_module
from queue import Empty, SimpleQueue

from .config import settings
from .ingest.consumer import pipeline
from .seed import VESSEL_POSITIONS

log = logging.getLogger(__name__)


class EmbeddedSimulator:
    def __init__(self):
        simulator = import_module("sensor-simulator.simulator")
        fleet, _ = simulator.load_trucks()
        for vessel_id, (lat, lon, temp) in VESSEL_POSITIONS.items():
            # Both container ships are anchored. Their refrigeration still reports.
            fleet.append({
                "id": vessel_id, "device_id": f"VESSEL-{vessel_id}", "ideal": temp - 0.5,
                "safe_max": pipeline.truck_info[vessel_id]["safe_max_temp_c"],
                "start_frac": 0, "route": {"coords": [(lat, lon)], "cum": [0], "duration_min": 1},
            })
        rng = random.Random(7)
        self.fleet = {row["id"]: simulator.Truck(row, rng) for row in fleet}
        self.commands = SimpleQueue()

    def control(self, target, command):
        if target != "all" and target not in self.fleet:
            return False
        self.commands.put((target, command))
        return True

    def tick(self, elapsed):
        while True:
            try:
                target, command = self.commands.get_nowait()
            except Empty:
                break
            targets = self.fleet.values() if target == "all" else (self.fleet[target],)
            for truck in targets:
                truck.control(command)
        for vehicle_id, truck in self.fleet.items():
            if not truck.paused:
                reading = truck.step(elapsed)
                if vehicle_id in VESSEL_POSITIONS:
                    reading["speedKmh"] = 0.0
                pipeline.handle(reading)
            for event in truck.drain_events():
                pipeline.handle_event(event, vehicle_id)

    async def run(self, stop):
        interval = settings.reading_interval_s
        previous = time.monotonic() - interval
        while not stop.is_set():
            now = time.monotonic()
            try:
                await asyncio.to_thread(self.tick, now - previous)
            except Exception:
                log.exception("Embedded simulator tick failed")
            previous = now
            try:
                await asyncio.wait_for(stop.wait(), max(0, interval - (time.monotonic() - now)))
            except asyncio.TimeoutError:
                pass
