# GCC Food Resilience Intelligence Platform — User Guide

## What This Platform Does (The Big Picture)

Qatar imports over **90% of its food** by sea through Hamad Port. When something disrupts that supply chain — a port blockage, a border delay, a cold storage failure, extreme heat — perishable food (chicken, milk, dairy) starts spoiling before it reaches stores.

This platform watches the entire journey from **ship to shelf** in real time:

```
Container Ships → Hamad Port → Cold Warehouses → Refrigerated Trucks → Stores
```

It detects disruptions early, calculates how much food is at risk, suggests responses, and keeps a **human operator in control** of every major decision.

---

## The Left Sidebar — Navigation

| Icon | Label | What it is |
|------|-------|------------|
| ◈ | **OPS** | Command Center — the main dashboard, your first screen |
| ⬡ | **FLEET** | Fleet & Vessels — list of all trucks and container ships |
| ⚡ | **SHOCK** | Supply Shock Response — the disruption alert and approval system |
| ◉ | **ALERT** | Incidents — real-time sensor alarms (temperature breach, door open, etc.) |
| ▶ | **SIM** | Simulation — run a "what if" scenario on any truck |
| ◫ | **MODEL** | Mathematical Model — see the raw physics calculations in detail |
| ◎ | **OPT** | Optimization — find the cheapest/safest warehouse to reroute cargo |
| ▤ | **LOSS** | Food-Loss Analytics — how much food has been saved or lost over time |
| ▦ | **INV** | Inventory — what's in each warehouse and store |
| ⇄ | **CMP** | Scenario Comparison — compare two scenarios side by side |
| ▧ | **MAP** | Fleet Map — full-screen map of all vehicles and locations |
| ☾/☀ | **DARK/LIGHT** | Switch between dark and light theme |

---

## Page-by-Page Guide

---

### ◈ OPS — Command Center

**What it does:** This is the main overview screen. Think of it as the control room wall screen.

**Top row stats:**
- **Fleet Active** — how many trucks and vessels are being tracked (e.g. "4 trucks · 2 vessels")
- **At Risk** — how many vehicles currently have HIGH or CRITICAL risk scores (bad temperature, sensor fault, etc.)
- **Food Saved** — total kilograms of food the system has prevented from spoiling today
- **Loss Prevented** — financial value (QAR) of food waste that was avoided

**Live Map (left side):**
- Shows Qatar with all vehicles, warehouses, stores, and ports
- **🚢 Ship icons** = container vessels (MV Qatar Star, MV Pearl Princess) anchored in the Persian Gulf at Hamad Port
- **🚛 Truck icons** = refrigerated trucks delivering inland
- **WH icons** = cold storage warehouses
- **Cart/circle icons** = supermarkets and hypermarkets
- **⚓ HAMAD PORT** = the main import port
- Clicking a vehicle opens its detail page
- Icon colour = risk level (green=safe, amber=medium, red=critical)

**Active Incidents (right side):**
- Lists any open alarms right now (e.g. "Temperature excursion on T102")
- Each incident has a severity: LOW / MEDIUM / HIGH / CRITICAL

**Sensor Monitoring (right side, below incidents):**
- A mini temperature bar for every vehicle
- Green bar = temperature is within safe range
- Red bar = temperature has exceeded safe limits
- 🚢 V001 and 🚢 V002 are the vessels
- 🚛 T101–T104 are the land trucks

**Simulation Control (bottom right):**
- Pick any truck and a failure scenario, then click START SIM to simulate a problem
- This is for demo/testing — it drives fake sensor readings through the full pipeline

---

### ⬡ FLEET — Fleet & Vessels

**What it does:** A sortable list of every vehicle in the network with live sensor readings.

**Columns:**
- **ID** — the vehicle identifier (T101 = truck, V001 = vessel). Blue VESSEL badge for ships.
- **Name** — full name (e.g. "🚢 MV Qatar Star" or "🚛 Truck T102")
- **Temperature** — current cargo hold temperature in °C
- **Humidity** — relative humidity inside the cargo hold
- **Speed** — current speed in km/h (0 for vessels at anchor)
- **Risk Level** — LOW / MEDIUM / HIGH / CRITICAL

**Filter buttons (top):** Click ALL, CRITICAL, HIGH, MEDIUM, or LOW to filter by risk.

**Clicking a row** opens the full vehicle detail page.

---

### ⚡ SHOCK — Supply Shock Response

**What it does:** The core new feature of this hackathon project. This is the **human-in-the-loop disruption response system**.

**The workflow:**
```
DETECTED → SIMULATING → PENDING REVIEW → APPROVED → EXECUTING → VERIFYING → RESOLVED
```

**Alert List (left column):**
Each card shows:
- **Severity badge** (CRITICAL / HIGH / MEDIUM / LOW) — how serious is this disruption
- **Status chip** — where in the workflow it is
- **P50 delay** — most likely extra delay in hours (50% chance it's this long or less). Labelled PREDICTED.
- **P90 delay** — worst-case delay in hours (90% chance it's this long or less). Labelled PREDICTED.
- **Confidence %** — how certain the system is about this disruption signal

**Current seeded events:**
1. **EVT-001** — Hamad Port Container Congestion (severity 72, P50=18h, P90=36h)
2. **EVT-002** — Abu Samra Border Crossing Delay (severity 55, P50=12h, P90=24h)
3. **EVT-003** — WH01 Cold-Storage Power Outage (severity 88, P50=6h, P90=14h)
4. **EVT-004** — Extreme Heat Advisory (severity 40, resolved)

**HITL Approval Drawer (right side)** — appears when you click an alert:
- **Evidence section** — where the signal came from (source URL), region, ambient temperature
- **Delay Uncertainty Band** — P50 and P90 delay shown as large numbers with PREDICTED badge
- **Response Options** (6 options ranked by food saved):
  - **CONTINUE** — do nothing, let the shipment proceed as-is. Free, but risky.
  - **REROUTE** — divert the cargo via an alternative cold corridor
  - **PRIORITY DELIVERY** — expedite direct to retail stores immediately
  - **RELEASE RESERVE** — draw from Qatar's strategic cold reserve at Umm Salal (requires Ministry approval)
  - **LOCAL RAMP-UP** — increase production at Al Khor local dairy/poultry farm
  - **DISPOSE** — write off the batch as unsafe. Last resort. ⚠ Requires QA inspector sign-off.
- **Expected Outcome** — for the selected option: Food Saved (kg), Days of Cover Gained, Cost (QAR)
- **Approve / Reject buttons** — the operator makes the final call. The system never acts without human approval.

**+ Ingest Alert button (top right):** Manually inject a new disruption for the demo.

---

### ◉ ALERT — Incidents

**What it does:** Real-time alarm log from the vehicle sensors.

**Types of incidents:**
- **Temperature Excursion** — cargo temperature went above the safe maximum (e.g. chicken above 4°C)
- **Refrigeration Failure** — the cooling unit switched off
- **Door Left Open** — cargo door was open for more than 15 seconds while moving
- **G-Force Shock** — the truck hit a bump or braked hard (risk of product damage)
- **Traffic Delay** — truck has been stationary too long, extending the journey time

Each incident shows: which truck, severity, current status (OPEN or RESOLVED), and when it started.

---

### ▶ SIM — Simulation

**What it does:** Run a controlled "what if" scenario to see how the system responds.

**How to use:**
1. Pick a truck from the dropdown
2. Pick a scenario (Temperature Excursion, Refrigeration Failure, etc.)
3. Click **START SIM** (or use the Simulation Control panel on the OPS page)
4. Watch the temperature charts update live
5. Click **STOP SIM** to end

**What it tests:** The simulation drives fake sensor readings through the real ingestion pipeline — the same validation, normalization, risk scoring, and incident rules that run in production. It's the fastest way to show judges how the system responds to a cold-chain failure.

---

### ◫ MODEL — Mathematical Model

**What it does:** Shows the underlying physics calculations for a selected truck's cargo.

**Key numbers explained:**
- **Current Temperature** — live reading from the sensor (°C). Labelled MEASURED.
- **Thermal Exposure** — total °C·minutes the cargo has spent above safe temperature. The higher this number, the more microbial growth has occurred. Labelled CALCULATED.
- **Deterioration Fraction** — what percentage of the cargo's total shelf life has been consumed (0% = fresh, 100% = spoiled). Uses the **Arrhenius equation** (standard food science formula). Labelled CALCULATED.
- **Remaining Shelf Life** — hours left before the product is unsafe to sell. Labelled CALCULATED.
- **Spoilage Probability** — the system's estimate of the chance this batch is already spoiled. Labelled CALCULATED.
- **OpenDecider System-1 Read** — a typed AI decision (not text generation) that corroborates the math. Labelled PREDICTED. It never overrides the numbers.

**The Arrhenius formula** (what the system uses):
```
k(T) = k_ref × exp( Ea/R × (1/T_ideal − 1/T_actual) )
```
Where k = deterioration rate, Ea = activation energy (product-specific), R = gas constant, T = temperature in Kelvin.

---

### ◎ OPT — Optimization

**What it does:** Finds the best warehouse to send a truck's cargo to, minimising total cost.

**What it minimises:**
```
Total Cost = Transport Cost + Food Loss Cost + Delay Cost
```

**Candidates table** — shows all warehouses with:
- Distance and ETA
- Whether the temperature envelope matches the product's safe range
- Whether there's enough capacity for the cargo
- Expected loss % if routed there
- Total objective value (lower = better)

**Feasibility checks:**
- ETA must be ≤ remaining shelf life
- Warehouse temperature must match product requirements
- Warehouse must have enough available capacity

The lowest-cost feasible option is highlighted as the recommendation (OPTIMIZED).

---

### ▤ LOSS — Food-Loss Analytics

**What it does:** Shows historical food loss and prevention data over the last 14 days.

**Key metrics:**
- **Total Food Lost** — kg of food that spoiled and was disposed of
- **Total Food Saved** — kg that the platform's interventions prevented from spoiling
- **Loss Rate %** — lost ÷ total as a percentage
- **CO₂e Avoided** — the carbon equivalent saved by not wasting food (2.5 kg CO₂e per kg food, FAO 2013 figure). Labelled CALCULATED.

**Charts:**
- Loss over time by day
- Breakdown by truck, product type, and cause

---

### ▦ INV — Inventory

**What it does:** Shows current stock levels across all warehouses and stores.

**Columns:**
- **Location** — which warehouse or store
- **Product** — what type of food
- **Quantity** — kg in stock
- **Status** — in_stock, low, or depleted
- **Spoilage Risk** — the system's calculated risk that this inventory will spoil before it's sold
- **Expiry** — when the batch expires

Useful for seeing if releasing reserves (from the SHOCK page) is feasible.

---

### ⇄ CMP — Scenario Comparison

**What it does:** Side-by-side comparison of two scenarios — what happens *without* intervention vs *with* the optimized response.

Shows:
- Food loss % without intervention
- Food loss % with optimization applied
- How much the platform improved the outcome

---

### ▧ MAP — Fleet Map

**What it does:** Full-screen interactive map of all vehicles and locations in Qatar.

**Features:**
- Truck markers pulse when they have an active incident
- Warehouse markers show capacity
- Clicking any marker opens a popup with live readings
- Filtering by risk level (top bar)
- Automatically fits to show all active vehicles

---

## Vehicle Detail Page

Reached by clicking any truck/vessel in the Fleet or Sensor Monitoring panel.

**Header:** Vehicle ID · Product · Risk Level

**Product panel:**
- Product name, batch ID, quantity in kg

**Live Temperature:**
- Large readout in °C
- Safe range shown below (e.g. "Safe: 0°C – 4°C")
- Thermometer bar (green = in range, red = breach)
- Warning if temperature is above safe maximum

**Sensor Readings:**
- Humidity, Speed, G-Force, Door status, Refrigeration status
- Spoilage Probability, Remaining Shelf Life (hours), Thermal Exposure
- AI Confidence — how confident OpenDecider's System-1 read is

**Recommended Action:** What the optimization engine suggests right now (CONTINUE, MONITOR, DIVERT, etc.)

**Charts (right side):**
- Temperature Over Time
- Humidity Over Time
- GPS Trajectory (map of the route taken)

---

## What the Coloured Badges Mean

### Risk Levels
| Colour | Level | Meaning |
|--------|-------|---------|
| 🟢 Teal | LOW | Temperature is in range, no issues |
| 🟡 Amber | MEDIUM | Minor excursion or slight anomaly |
| 🟠 Orange | HIGH | Significant temperature breach or long delay |
| 🔴 Crimson | CRITICAL | Severe breach, >4°C deviation, or sensor fault |

### Provenance Badges (on every number)
Every numeric value on screen has a small coloured badge that tells you *where the number came from*:

| Badge | Meaning |
|-------|---------|
| **MEASURED** | Came directly from a physical sensor on the vehicle |
| **CALCULATED** | Computed by the deterministic math engine (Arrhenius, etc.) |
| **PREDICTED** | A forecast or probabilistic estimate (e.g. P50/P90 delay) |
| **OPTIMIZED** | Output of the cost-minimisation algorithm |
| **AI-EXPLAINED** | Generated by the OpenDecider/LLM explainer layer |
| **SYNTHETIC** | Demo/seed data — not a real measurement |

This matters for food safety liability. The system never presents a prediction as a certified measurement.

---

## Key Concepts

### P50 and P90 Delays
When the system estimates how long a disruption will last, it gives two values:
- **P50** = the delay that will be exceeded only 50% of the time (most likely case)
- **P90** = the delay that will be exceeded only 10% of the time (worst realistic case)

Planning responses using P90 is more conservative and safer for perishable food.

### Days of Cover (DoC)
How many days' worth of demand is covered by current viable stock + reserves + local production:
```
DoC = (Viable Inventory + Reserves Released + Local Surge) ÷ Daily Demand
```
Qatar's target is at least 7 days of cover for critical chilled products.

### Remaining Shelf Life (RSL)
Hours left before a product must be disposed of. The minimum for retail is 24 hours (product must arrive at the store with at least 24h RSL). Below that threshold, the system marks the batch as non-viable.

### The 6 Response Options
| Action | When to use |
|--------|-------------|
| **CONTINUE** | Delay is short and cargo will arrive with RSL intact |
| **REROUTE** | Current route is blocked; alternative corridor available |
| **PRIORITY DELIVERY** | Expedite direct to retail to cut delay time |
| **RELEASE RESERVE** | Draw from Umm Salal strategic reserve — requires Ministry authorisation |
| **LOCAL RAMP-UP** | Increase production at Al Khor farm — takes 24–48h to ramp |
| **DISPOSE** | Cargo is already unsafe — requires physical QA sign-off before execution |

---

## The Two Vessels

| Vessel | Cargo | Position |
|--------|-------|----------|
| **MV Qatar Star** (V001) | 8,500 kg Fresh Chicken | At anchor, Persian Gulf, east of Hamad Port |
| **MV Pearl Princess** (V002) | 5,000 kg Fresh Milk | At anchor, Persian Gulf, east of Hamad Port |

Both vessels are monitored at 2°C (within the safe range for chilled poultry and dairy). Their cargo is linked to the port disruption events on the SHOCK page — a Hamad Port congestion event directly affects when this cargo can be offloaded and refrigerated.

---

## The Four Trucks

| Truck | Route | Cargo |
|-------|-------|-------|
| **T101** | Central Warehouse → Al Khor | 700 kg Fresh Chicken |
| **T102** | Hamad Port → Central Warehouse | 500 kg Fresh Chicken |
| **T103** | Central Warehouse → Al Wakrah | 800 kg Fresh Milk |
| **T104** | Central Warehouse → Lusail | 1,200 kg Lettuce |

T102 is the critical "first mile" truck — it collects cargo directly from Hamad Port. Any port disruption immediately impacts T102's schedule.

---

## Running the Demo (Step by Step)

1. **Open** `localhost:5176` in your browser
2. **OPS page** shows the map with vessels at Hamad Port and warehouses in Doha
3. **Click SHOCK** in the sidebar → see the 4 disruption events
4. **Click EVT-003** (WH01 Power Outage, severity 88) → the HITL drawer opens
5. **Click "Run Simulation"** → the system calculates P50/P90 impact on all cargo
6. **Select REROUTE** option → see food saved (kg), cost (QAR), days of cover gained
7. **Click Approve** → the decision is recorded in the audit log
8. Go back to **OPS** — the map counter now shows the event as resolved
9. **Click FLEET** → see 🚢 V001 and 🚢 V002 in the vessel list with VESSEL badges
10. **Click V001 (MV Qatar Star)** → see the vessel detail with temperature, cargo info, GPS

---

*All data labelled SYNTHETIC. No values represent certified food-safety measurements or official government figures.*
