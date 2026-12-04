# The data pack and the fleet simulator

Everything the data lane owns. Every file carries a `source` column or property,
so you always know whether a number is real open data or an approximation.
For the rest of the repository, see [file-map.md](file-map.md).
See the [README](../README.md) for the project as a whole.

## What's inside

| File | What it is | Source |
| --- | --- | --- |
| `data/products.csv` | Rules per product: ideal temperature, shelf life, Q10, alert limit, minimum freshness on arrival, value per kg | Storage guidance (USDA Agriculture Handbook 66) + demo assumptions — calibrate with pilot data. Values per kg are placeholders. |
| `data/places.csv` | Port, border crossing, cold warehouse, cold store, supermarkets, food-bank partner | Approximate area locations; real supermarkets added from OpenStreetMap when you run the fetch |
| `data/routes.geojson` | 6 truck routes around Qatar, with distance and duration | Approximate straight segments; real road geometry from OSRM when you run the fetch |
| `data/heat_by_hour.csv` | Outside air temperature, humidity and a 0–100 heat-risk score per route per hour, next 48 h | Synthetic typical-September curve; real Open-Meteo forecast when you run the fetch |
| `data/dispatch_suggestions.csv` | Best and worst departure time per route (05:00–20:00) and freshness saved at loading | Computed from the heat data |
| `scripts/places.py` | Place list, route list and the 12-truck fleet (TRK-07 = the real NodeMCU sensor) | — |
| `scripts/build_data.py` | Rebuilds every data file | OSRM, OpenStreetMap (Overpass), Open-Meteo — all free, no account |
| `sensor-simulator/simulator.py` | Simulated fleet publishing over MQTT, with faults you can trigger | — |

**Every data file has a `source` column or property**, so you always know whether a number is real or approximate.

## Step 1 — get the real open data (on a laptop with internet)

```bash
pip install requests paho-mqtt
python scripts/build_data.py            # real data; falls back to approximate per source if a service fails
python scripts/build_data.py --offline  # approximate data only
```

Run it the day before the demo so the heat forecast covers demo day.

## Run the HISN simulator

Run `make dev-sim` to publish fleet readings every three seconds on
`coldchain/trucks/<truck_id>/telemetry`. Run `make dev-sim-dry` to inspect sample
readings locally. The NodeMCU publishes its hardware payload every two seconds
on `hisn/<truck_id>/telemetry`.

Use the OPS simulation controls to apply a scenario to a truck. From the
command line, `make scenario TRUCK=T102 SCENARIO=REFRIGERATION_FAILURE`
applies a refrigeration failure and `make reset` restores normal operation.
