# GCC Food Resilience — how the demo works

The app answers two questions at different scales. **SIM** asks what happens to one shipment when its journey changes. **SHOCK** asks how the supply network could respond when a port, border crossing, or warehouse is disrupted. Start with the chicken truck to see the evidence, then open Shock to see how an operator chooses a response.

## A three-minute walkthrough

1. Open [Truck T102](http://127.0.0.1:57285/trucks/T102). It carries **500 kg of Fresh Chicken**, batch **CHK-1029**, with a configured temperature range of **0–4 °C**. The local launcher starts a refrigeration failure on this truck.
2. Open [SIM](http://127.0.0.1:57285/simulation) and select **T102**. The screen can initially show **T101**, which carries a different chicken batch. Reset T102 to see a normal baseline, let several readings arrive, then select **Refrigeration Failure** and press **Start**. Reset preserves the stored chart history.
3. Return to T102. Look for the cooling indicator switching off, the temperature rising past the 4 °C line, and exposure accumulating. The simulator publishes about every **3 seconds**. The truck-detail history polls every **30 seconds**, so the chart can update several points at once. Select **Normal** and start again to watch the simulated air temperature move back toward its setpoint.
4. Open [SHOCK](http://127.0.0.1:57285/disruptions), select the **Hamad Port congestion** event and run its simulation. Compare the feasible actions, kilograms saved, cost and shelf-life estimates. In the verified run, OpenDecider recommended **REROUTE**. The operator can approve or reject an option. Approval records a simulated decision.

These links use the port assigned to the verified local session. After a restart, [Open Dashboard.cmd](./zip-start/Next-Gen-QSTP-Hackathon-main/Open%20Dashboard.cmd) opens the new address. Keep the launcher running during the demo.

## What each screen is for

| Screen | What to use it for |
|---|---|
| **OPS** | Start here for a fleet-wide view of conditions and alerts. |
| **FLEET** and **Truck detail** | Pick a shipment and inspect its batch, temperature, humidity, GPS trail, exposure and recommended action. |
| **MAP** | See where vehicles are along their routes. Four road trucks move in the simulator. Two vessels have seeded positions at sea. |
| **ALERT** | Inspect incidents raised by the backend as incoming readings meet its alert rules. |
| **SIM** | Change one truck’s scenario and watch its readings. Start applies the selected scenario; Stop pauses it; Reset returns it to its initial state. |
| **MODEL** | Inspect how the system turns a batch’s temperature history into estimates of deterioration, remaining shelf life and risk. |
| **OPT** | Examine shipment-level intervention options and the reasoning behind a recommendation. |
| **LOSS** and **INV** | Review estimated food loss or savings and the inventory picture. Estimated kilograms saved are scenario outputs; actual savings would require follow-up measurements. |
| **CMP** | Compare scenarios side by side to explain how different assumptions change the outcome. |
| **SHOCK** | Simulate a network disruption, compare six responses and record an operator decision. |

## How a reading reaches the graph

**Simulator → MQTT broker → FastAPI backend → PostgreSQL and Redis → dashboard**

The simulator reads the truck, batch, product and route definitions. On each tick it calculates a new cargo-air temperature, humidity, speed and GPS position. A refrigeration failure switches cooling off and moves temperature toward ambient. A traffic delay slows movement. A door-left-open scenario changes the door state and warming behavior. The speed multiplier accelerates progress along the route; the temperature calculation still uses elapsed seconds.

The MQTT broker carries sensor messages to the backend and carries scenario commands back to the simulator. The backend checks the device ID and reading values, normalizes valid messages, computes risk and updates incidents. **PostgreSQL** keeps the timestamped history for charts and the records for batches, incidents and decisions. **Redis** keeps the latest truck state for quick reads. The React dashboard fetches history through the API and receives live fleet updates over a WebSocket.

### How to read the chicken graphs

| Graph | What a change means |
|---|---|
| **Temperature** | Simulated cargo-air temperature. Crossing 4 °C means the demo chicken batch is above its configured upper limit. The reading alone does not establish whether the food is safe. |
| **Humidity** | Simulated relative humidity inside the vehicle. Use it alongside door and cooling status when explaining an event. |
| **GPS trajectory** | Successive positions along the stored route. Traffic and the simulation speed control affect how quickly points move along it. |
| **Thermal exposure** | Combines how far and how long the load was above its limit. For example, ten minutes at 7 °C with a 4 °C limit contributes **30 °C·minutes** to the backend calculation. |

**One chart detail worth changing:** the frontend exposure graph currently assumes five seconds per sample, while the local simulator sends readings every three seconds. The backend uses timestamps. The graph can therefore disagree with the backend metric even for the same readings. For a numerically consistent presentation, calculate chart intervals from consecutive timestamps or plot the backend series directly.

## What Shock calculates

A **supply shock** is an event that changes the availability, timing or condition of food across the network. The seeded examples include port congestion, a border delay, a cold-storage power outage and extreme heat. A physical bump recorded by a truck’s G-force sensor is a separate kind of event.

Each supply event includes two delay assumptions. **P50** represents a median-delay scenario. **P90** represents a longer-delay scenario used to stress-test the plan. In this version those hours come from the event record. **Remaining shelf life** estimates how much usable time the batch has after exposure and delay. **Days of cover** expresses available supply relative to daily demand.

| Response | Operational meaning |
|---|---|
| Continue | Keep the planned route and assess whether enough shelf life remains. |
| Reroute | Send the shipment through an alternative cold-chain route or storage node. |
| Priority delivery | Expedite an eligible load directly to retail. |
| Release reserve | Draw on stored strategic inventory to cover a shortfall. |
| Local ramp-up | Increase domestic production to cover a gap that lasts long enough for new output to arrive. |
| Dispose | Record a write-off with physical QA sign-off. |

The Shock backend evaluates options using shipment quantities, storage capacity, reserve stock, production lead times and event delays. It ranks feasible non-disposal options by estimated food saved, breaking ties by lower cost. The app also asks OpenDecider for a recommendation, urgency and review signals. The model receives a text summary that includes the engine’s top feasible response, so agreement between the two is corroboration from shared inputs. Approval of **Dispose** or **Release reserve** requires a named QA inspector in the demo API.

## What the AI learned

The RTX laptop serves a **Qwen3-4B base model with a fine-tuned OpenDecider adapter**. The two training passes used 36 synthetic examples covering the six Shock actions. The second pass selected the expected action in **5 of 6** held-out synthetic cases. It still chose reserve release for the local-production case. Six cases are too few to establish field accuracy.

The temperature and GPS graphs come from the simulator. Backend formulas use temperature history to estimate deterioration and remaining shelf life. OpenDecider supplies an additional decision signal. The delay and shelf-life LightGBM models described in the handoff remain untrained. Downloaded reference datasets are separate from the live telemetry database. [Saved model evaluation](./zip-start/Next-Gen-QSTP-Hackathon-main/training/models/opendecider-coldchain-v2/evaluation.json)

## Where to make changes

Paths below are relative to the [project folder](./zip-start/Next-Gen-QSTP-Hackathon-main/).

| If you want to change… | Start here | What it affects |
|---|---|---|
| Which truck carries chicken, its quantity or its safe range | `data/trucks.csv`, `data/product_batches.csv`, `data/products.csv` | Truck → batch → product mapping. Check the batch range as well as the product defaults. Restart the local stack to reload seed and simulator data. |
| How fast a failed fridge warms, or what an open door does | `sensor-simulator/scenarios.py` and `sensor-simulator/simulator.py` | Scenario parameters and per-tick physics. |
| The road or movement shown on the map | `data/routes.csv` and `sensor-simulator/fleet.py` | Route waypoints, duration and map animation speed. |
| Which scenario opens at startup or how often readings arrive | `open_dashboard.py` | Local service startup, simulator interval, initial T102 failure and opening page. |
| Graph units, axes, exposure math or refresh interval | `frontend/src/components/charts/`, `frontend/src/pages/TruckDetail.tsx`, `frontend/src/hooks/useTelemetry.ts` | Chart calculations, presentation and history refresh. |
| An alert or estimated shelf-life response | `backend/config.py`, `backend/processing.py`, `backend/intelligence/features.py` | Thresholds, exposure tracking and deterioration formulas. The original handoff asks that the Arrhenius implementation be preserved. |
| A port disruption, reserve or producer | `data/disruption_events.csv`, `data/supply_nodes.csv`, `data/strategic_reserves.csv`, `data/local_production.csv` | Event assumptions and resources available to the simulation. |
| Why one Shock action ranks above another | `backend/intelligence/shock.py` and `backend/routers/resilience.py` | Feasibility, ranking, simulation results and approval workflow. The live simulation recomputes options; editing `data/response_options.csv` alone will not change that calculation. |
| The examples or questions used by the AI | `training/finetune_shock.py` and `backend/intelligence/opendecider.py` | Synthetic training cases, answer choices and the text sent to the model. For the next training round, collect reviewed cases where reserve release and local production compete. |

For a presentation change, start with the graph or screen file. For a change in simulated behavior, start with the scenario and data files. For a change in the recommended supply response, inspect the option ranking and the model’s input summary before retraining.
