# Claude Edits Log

> This file tracks every edit Claude made, any mistakes encountered, and how
> they were fixed. When auto-compact fires, re-read this file to stay in sync.

---

## Session: 2026-12-05 — Live Ticker + Performance Fix

### Goal
1. Make the hosted demo at `https://hisn-gulf-food-resilience.onrender.com` feel
   alive — trucks moving, telemetry updating, incidents firing — without MQTT,
   Redis, or the sensor simulator.
2. Fix the app feeling slow/laggy on Render's free tier.

---

### Edit 1: `backend/ticker.py` (NEW FILE)

**What:** A background asyncio telemetry ticker that runs inside FastAPI's event
loop when MQTT is offline.

**How it works:**
- On startup, loads all trucks, their routes (waypoints from `data/routes.csv`),
  batch info, and product safe-temp ranges from the database.
- Every 4 seconds, for each truck:
  - Advances position along its route using `geo.py`'s `Route.point_at(frac)`,
    ping-ponging between start and end over a ~300 s cycle.
  - Generates realistic telemetry: temperature near ideal with Gaussian noise,
    humidity ~92%, speed 30-55 km/h, small g-force jitter.
  - ~0.8% chance per tick of a random event: temperature spike, door left open,
    or g-force shock — with cooldown to prevent event storms.
  - Stores reading in `sensor_readings` via SQLAlchemy (same schema as the MQTT
    consumer).
  - Updates the in-process cache (`cache.set_truck_state`).
  - Broadcasts `TRUCK_STATE_UPDATED` via WebSocket so the frontend updates
    instantly.
- For vessels (no route): gentle GPS drift at anchor, zero speed.

**Mistakes / Issues:** None — module imported and ran cleanly on first try.

---

### Edit 2: `backend/main.py` (MODIFIED)

**What:** Wire the ticker into the FastAPI lifespan.

**Changes:**
- Added `from .ticker import ticker` import.
- After `pipeline.start()`, wait 3 seconds then check if MQTT connected. If not,
  start `ticker.start()`.
- Added `ticker.stop()` to the shutdown path.

**Mistakes / Issues:** None.

---

### Edit 3: Frontend Polling Intervals (MULTIPLE FILES MODIFIED)

**What:** The aggressive polling was hammering the slow Render server, making
the UI feel laggy. Since WebSocket delivers real-time updates, polling is only
a fallback — it doesn't need to be fast.

**Files and changes:**

| File | Before | After | Why |
|------|--------|-------|-----|
| `frontend/src/hooks/useTrucks.ts` | `refetchInterval: 10_000` | `30_000` | WS pushes `TRUCK_STATE_UPDATED` live |
| `frontend/src/hooks/useIncidents.ts` | `refetchInterval: 15_000` | `60_000` | WS pushes `INCIDENT_CREATED/UPDATED` |
| `frontend/src/hooks/useTruckDetail.ts` | `refetchInterval: 5_000` | `20_000` | Detail page gets WS updates too |
| `frontend/src/api/hooks/useModel.ts` | `POLL_MS=2000, IDLE=5000` | `8000, 30_000` | Model chain is expensive on slow server |
| `frontend/src/api/hooks/useSimulation.ts` | `refetchInterval: 2000` | `10_000` | Sim state doesn't change that fast |
| `frontend/src/api/hooks/useDisruptions.ts` | `refetchInterval: 15_000` | `60_000` | Disruptions are static demo data |
| `frontend/src/screens/map/MapScreen.tsx` | `refetchInterval: 5_000` | `20_000` | Map gets WS updates for positions |
| `frontend/src/App.tsx` | `staleTime: 5_000, gcTime: 60_000` | `20_000, 300_000` + `refetchOnWindowFocus: false` | Prevent cascade refetches on tab switch |
| `frontend/src/api/client.ts` | `timeout: 10_000` | `30_000` | Render cold starts can exceed 10s |

**Mistakes / Issues:** None — TypeScript compiled clean (`npx tsc --noEmit`).

---

### Net Effect

| Metric | Before | After |
|--------|--------|-------|
| API requests per minute (idle dashboard) | ~20-30 | ~4-6 |
| Trucks moving on map | No (static seed data) | Yes (4s tick cycle) |
| WebSocket live feed | Silent (no MQTT) | Active (ticker broadcasts) |
| Render response under load | Competing with polls | Much less contention |
| Random incidents firing | Never | ~0.8%/tick chance per truck |

---

## How to redeploy

Push and Render will auto-deploy. The ticker starts automatically when it
detects MQTT is offline (which it always is on Render).

---

*When auto-compact fires, re-read this file for full context.*
