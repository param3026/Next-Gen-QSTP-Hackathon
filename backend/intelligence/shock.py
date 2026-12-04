"""Shock-to-Shelf supply disruption impact math.

Extends the existing Arrhenius deterioration model in features.py to handle
supply-chain level disruptions: delay-coupled Projected RSL (P50/P90),
regional Days of Cover, and feasibility evaluation for the 6 response options.

CRITICAL: All thermal math reuses deterioration_rate() from features.py —
no duplicate Arrhenius implementation here.

Response options:
  CONTINUE        — shipment proceeds on current route; check if RSL > ETA
  REROUTE         — divert via an alternative cold corridor
  PRIORITY_DELIVERY — expedite directly to retail; check RSL > direct ETA
  RELEASE_RESERVE — draw from RES-USL strategic reserve
  LOCAL_RAMP_UP   — ramp up FRM-BLD local production
  DISPOSE         — write off; always feasible; requires QA sign-off
"""
from __future__ import annotations

import math
import uuid

from ..config import settings
from .features import deterioration_rate

# ── Product specs (mirrors data/products.csv defaults) ──────────────────────
# Used when a full batch record is not available during disruption simulation.
PRODUCT_SPECS: dict[str, dict] = {
    "fresh_chicken": {
        "ideal_c": 2.0,
        "shelf_life_hours": 168.0,
        "ea_j_mol": 90_000.0,
        "safe_max_c": 4.0,
        "value_qar_kg": 20.0,
    },
    "fresh_milk": {
        "ideal_c": 4.0,
        "shelf_life_hours": 240.0,
        "ea_j_mol": 80_000.0,
        "safe_max_c": 6.0,
        "value_qar_kg": 6.0,
    },
}
_DEFAULT_PRODUCT = "fresh_chicken"


def _spec(product_key: str) -> dict:
    return PRODUCT_SPECS.get(product_key, PRODUCT_SPECS[_DEFAULT_PRODUCT])


# ── Core delay-coupled RSL calculation ──────────────────────────────────────

def projected_rsl(
    rsl_current_h: float,
    delay_h: float,
    temp_c: float,
    product_key: str = _DEFAULT_PRODUCT,
) -> dict:
    """Delay-coupled Projected RSL (Section 2B of master blueprint).

    Integrates deterioration_rate(T) over the delay window at a constant
    expected corridor temperature.  Returns both P50 and P90 projections
    when called with the respective delay.

    Args:
        rsl_current_h: Remaining shelf life right now (hours).
        delay_h:       Expected extra delay (hours) — pass p50 or p90.
        temp_c:        Expected corridor ambient temperature (°C).
        product_key:   "fresh_chicken" | "fresh_milk" | …

    Returns dict with rsl_projected_h, deterioration_added, feasible,
    provenance="CALCULATED".
    """
    spec = _spec(product_key)
    k = deterioration_rate(temp_c, spec["ideal_c"], spec["shelf_life_hours"], spec["ea_j_mol"])
    deterioration_added = min(1.0, k * delay_h)
    rsl_projected = max(0.0, rsl_current_h - spec["shelf_life_hours"] * deterioration_added)
    return {
        "rsl_projected_h": round(rsl_projected, 2),
        "deterioration_added": round(deterioration_added, 5),
        "feasible": rsl_projected >= settings.min_retail_rsl_hours,
        "provenance": "CALCULATED",
    }


# ── Regional Days of Cover ───────────────────────────────────────────────────

def days_of_cover(
    viable_kg: float,
    reserve_kg: float,
    local_kg: float,
    daily_demand_kg: float,
) -> float:
    """DoC = (I_viable + R_released + S_local) / daily_demand.

    Only batches with RSL_proj_p50 >= min_retail_rsl count as viable.
    Returns 0.0 if daily_demand_kg is zero.
    """
    if daily_demand_kg <= 0:
        return 0.0
    return round((viable_kg + reserve_kg + local_kg) / daily_demand_kg, 2)


# ── Option feasibility evaluator ────────────────────────────────────────────

def evaluate_options(
    event: dict,
    shipments: list[dict],
    nodes: list[dict],
    reserves: list[dict],
    local_prod: list[dict],
) -> list[dict]:
    """Evaluate the 6 response options for a disruption event using live data.

    Each option is computed from actual node/reserve/production data —
    not from pre-seeded CSV values.  The seed CSV is a reference only.

    Args:
        event:      DisruptionEvent row as dict.
        shipments:  List of active ProductBatch/Truck dicts in the affected corridor.
        nodes:      List of SupplyNode dicts.
        reserves:   List of StrategicReserve dicts.
        local_prod: List of LocalProduction dicts.

    Returns list of option dicts ordered by food_saved_kg descending.
    """
    p50 = float(event.get("p50_delay_hours") or 0)
    p90 = float(event.get("p90_delay_hours") or 0)
    ambient = float(event.get("ambient_temp_c") or settings.ambient_temp_c)
    simulation_id = str(uuid.uuid4())[:8]

    nodes_by_id = {n["node_id"]: n for n in nodes}

    # ── Aggregate shipment data ──────────────────────────────────────────────
    total_kg = sum(float(s.get("quantity_kg") or 0) for s in shipments)
    # Use first shipment's product if available; fall back to fresh_chicken.
    product_key = _DEFAULT_PRODUCT
    if shipments:
        pid = (shipments[0].get("product_id") or "").lower().replace(" ", "_")
        if pid in PRODUCT_SPECS:
            product_key = pid
    spec = _spec(product_key)

    # Average RSL from active shipments (or assume full shelf life for demo).
    if shipments:
        avg_rsl = sum(float(s.get("remaining_shelf_life_hours") or spec["shelf_life_hours"])
                      for s in shipments) / len(shipments)
    else:
        avg_rsl = spec["shelf_life_hours"] * 0.65  # 65% remaining for demo

    value_qar_kg = spec["value_qar_kg"]

    # ── CONTINUE ─────────────────────────────────────────────────────────────
    # Use reefer temperature for transit (not ambient), except for infrastructure
    # failure events where cooling is explicitly compromised.
    event_type = event.get("event_type") or ""
    is_infra_failure = "infrastructure" in event_type or "power" in event_type
    reefer_temp = spec["safe_max_c"] + 1.0  # slight warming in extended transit
    delay_temp = ambient if is_infra_failure else reefer_temp
    p50_rsl = projected_rsl(avg_rsl, p50, delay_temp, product_key)
    p90_rsl = projected_rsl(avg_rsl, p90, delay_temp, product_key)
    continue_feasible = p50_rsl["feasible"]
    continue_food_saved = 0  # baseline — no improvement over status quo

    # ── REROUTE ──────────────────────────────────────────────────────────────
    # Find an alternative node with capacity; assume 60% of p50 delay via alt corridor.
    reroute_node = next(
        (n for n in nodes if n["node_id"] not in (event.get("affected_node_id"), "")
         and float(n.get("available_capacity_kg") or 0) >= total_kg * 0.5
         and n.get("node_type") in ("warehouse", "strategic_reserve")),
        None,
    )
    reroute_eta = p50 * 0.6 if reroute_node else p50
    reroute_rsl = projected_rsl(avg_rsl, reroute_eta, 10.0, product_key)  # 10°C in reefer
    reroute_feasible = reroute_rsl["feasible"]
    reroute_food_saved = round(total_kg * 0.85, 0) if reroute_feasible else 0
    reroute_cost = round(reroute_eta * settings.transport_cost_per_km * 8.5, 0)

    # ── PRIORITY_DELIVERY ────────────────────────────────────────────────────
    # Expedite directly to retail: 40% of p50 delay, smaller batch.
    priority_eta = p50 * 0.4
    priority_rsl = projected_rsl(avg_rsl, priority_eta, 12.0, product_key)
    priority_kg = min(total_kg, 8000)  # direct-to-retail capacity cap
    priority_feasible = priority_rsl["feasible"]
    priority_food_saved = round(priority_kg * 0.9, 0) if priority_feasible else 0
    priority_cost = round(priority_eta * settings.transport_cost_per_km * 12.0, 0)

    # ── RELEASE_RESERVE ──────────────────────────────────────────────────────
    reserve = next(
        (r for r in reserves if r.get("product_id") == product_key),
        reserves[0] if reserves else None,
    )
    reserve_on_hand = float(reserve["on_hand_kg"]) if reserve else 0
    reserve_lead = float(reserve.get("release_lead_time_hours") or 4) if reserve else 4
    reserve_daily = float(reserve.get("daily_demand_kg") or 12000) if reserve else 12000
    reserve_feasible = reserve_on_hand > 0 and reserve_lead < avg_rsl
    reserve_doc_gained = round(reserve_on_hand / reserve_daily, 2) if reserve_daily > 0 else 0

    # ── LOCAL_RAMP_UP ────────────────────────────────────────────────────────
    producer = next(
        (p for p in local_prod if p.get("product_id") == product_key),
        local_prod[0] if local_prod else None,
    )
    surge_kg_day = float(producer["surge_capacity_daily_kg"]) if producer else 0
    ramp_hours = float(producer.get("ramp_up_hours") or 48) if producer else 48
    ramp_cost_kg = float(producer.get("unit_cost_qar_kg") or 22) if producer else 22
    ramp_feasible = surge_kg_day > 0
    ramp_daily_surplus = surge_kg_day - (reserve_daily if reserve_daily else 12000)
    ramp_food_kg = max(0, round(ramp_daily_surplus * (p50 / 24.0), 0))
    ramp_cost = round(surge_kg_day * ramp_cost_kg, 0)
    ramp_doc = round(surge_kg_day / reserve_daily, 2) if reserve_daily > 0 else 0

    # ── DISPOSE ──────────────────────────────────────────────────────────────
    # Always feasible; requires QA sign-off.
    spoiled_kg = round(total_kg * (1 - p50_rsl["rsl_projected_h"] / spec["shelf_life_hours"]), 0)

    options = [
        {
            "option_id": f"SIM-{simulation_id}-CONTINUE",
            "action_verb": "CONTINUE",
            "feasible": continue_feasible,
            "eta_hours": p50,
            "capacity_kg": total_kg,
            "cost_qar": 0,
            "food_saved_kg": continue_food_saved,
            "days_of_cover_gained": 0.0,
            "qa_signoff_required": False,
            "projected_rsl_p50_h": p50_rsl["rsl_projected_h"],
            "projected_rsl_p90_h": p90_rsl["rsl_projected_h"],
            "provenance": "OPTIMIZED",
        },
        {
            "option_id": f"SIM-{simulation_id}-REROUTE",
            "action_verb": "REROUTE",
            "target_node_id": reroute_node["node_id"] if reroute_node else None,
            "feasible": reroute_feasible,
            "eta_hours": reroute_eta,
            "capacity_kg": total_kg,
            "cost_qar": reroute_cost,
            "food_saved_kg": reroute_food_saved,
            "days_of_cover_gained": round(reroute_food_saved / (reserve_daily or 12000), 2),
            "qa_signoff_required": False,
            "projected_rsl_p50_h": reroute_rsl["rsl_projected_h"],
            "projected_rsl_p90_h": p90_rsl["rsl_projected_h"],
            "provenance": "OPTIMIZED",
        },
        {
            "option_id": f"SIM-{simulation_id}-PRIORITY_DELIVERY",
            "action_verb": "PRIORITY_DELIVERY",
            "target_node_id": "ST01",
            "feasible": priority_feasible,
            "eta_hours": priority_eta,
            "capacity_kg": priority_kg,
            "cost_qar": priority_cost,
            "food_saved_kg": priority_food_saved,
            "days_of_cover_gained": round(priority_food_saved / (reserve_daily or 12000), 2),
            "qa_signoff_required": False,
            "projected_rsl_p50_h": priority_rsl["rsl_projected_h"],
            "projected_rsl_p90_h": p90_rsl["rsl_projected_h"],
            "provenance": "OPTIMIZED",
        },
        {
            "option_id": f"SIM-{simulation_id}-RELEASE_RESERVE",
            "action_verb": "RELEASE_RESERVE",
            "target_node_id": "RES-USL",
            "feasible": reserve_feasible,
            "eta_hours": reserve_lead,
            "capacity_kg": reserve_on_hand,
            "cost_qar": 0,
            "food_saved_kg": 0,
            "days_of_cover_gained": reserve_doc_gained,
            "qa_signoff_required": False,
            "projected_rsl_p50_h": p50_rsl["rsl_projected_h"],
            "projected_rsl_p90_h": p90_rsl["rsl_projected_h"],
            "provenance": "OPTIMIZED",
        },
        {
            "option_id": f"SIM-{simulation_id}-LOCAL_RAMP_UP",
            "action_verb": "LOCAL_RAMP_UP",
            "target_node_id": "FRM-BLD",
            "feasible": ramp_feasible,
            "eta_hours": ramp_hours,
            "capacity_kg": surge_kg_day,
            "cost_qar": ramp_cost,
            "food_saved_kg": ramp_food_kg,
            "days_of_cover_gained": ramp_doc,
            "qa_signoff_required": False,
            "projected_rsl_p50_h": p50_rsl["rsl_projected_h"],
            "projected_rsl_p90_h": p90_rsl["rsl_projected_h"],
            "provenance": "OPTIMIZED",
        },
        {
            "option_id": f"SIM-{simulation_id}-DISPOSE",
            "action_verb": "DISPOSE",
            "feasible": True,
            "eta_hours": 0,
            "capacity_kg": spoiled_kg,
            "cost_qar": round(spoiled_kg * value_qar_kg, 0),
            "food_saved_kg": 0,
            "days_of_cover_gained": 0.0,
            "qa_signoff_required": True,
            "projected_rsl_p50_h": p50_rsl["rsl_projected_h"],
            "projected_rsl_p90_h": p90_rsl["rsl_projected_h"],
            "provenance": "OPTIMIZED",
        },
    ]

    # Rank by food_saved_kg descending (DISPOSE always last among feasible).
    feasible = sorted(
        [o for o in options if o["feasible"] and o["action_verb"] != "DISPOSE"],
        key=lambda o: (o["food_saved_kg"], -o["cost_qar"]),
        reverse=True,
    )
    infeasible = [o for o in options if not o["feasible"]]
    dispose = [o for o in options if o["action_verb"] == "DISPOSE"]
    return feasible + infeasible + dispose
