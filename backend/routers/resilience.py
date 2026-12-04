"""Shock-to-Shelf supply disruption response API.

Implements the resilience layer:

  GET  /api/disruptions                  — list all disruption events
  POST /api/disruptions/ingest           — ingest a new disruption signal
  POST /api/resilience/simulate          — run P50/P90 impact simulation
  GET  /api/resilience/options/{id}      — retrieve simulation results
  POST /api/resilience/approve           — record operator approval / rejection

Workflow state machine:
  DETECTED → SIMULATING → PENDING_REVIEW → APPROVED/REJECTED → EXECUTING → VERIFYING → RESOLVED
"""
from __future__ import annotations

import datetime as dt
import logging
import uuid

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import desc, select

from ..config import settings
from ..db import session_scope
from ..intelligence import opendecider as laya_mod
from ..intelligence import shock as shock_mod
from ..models import (
    ApprovalAuditLog,
    DisruptionEvent,
    LocalProduction,
    ProductBatch,
    StrategicReserve,
    SupplyNode,
    Truck,
)
from ..ws import manager

log = logging.getLogger("coldchain.resilience")

router = APIRouter(tags=["resilience"])


# ── Wire serialisers ──────────────────────────────────────────────────────────

def _event_wire(row: DisruptionEvent) -> dict:
    return {
        "eventId": row.event_id,
        "title": row.title,
        "eventType": row.event_type,
        "region": row.region,
        "affectedNodeId": row.affected_node_id,
        "severity": row.severity_0_100,
        "confidence": row.confidence_0_1,
        "p50DelayHours": row.p50_delay_hours,
        "p90DelayHours": row.p90_delay_hours,
        "ambientTempC": row.ambient_temp_c,
        "status": row.status,
        "sourceUrl": row.source_url,
        "provenance": row.provenance,
        "simulationResult": row.simulation_result,
        "createdAt": row.created_at.isoformat() if row.created_at else None,
        "updatedAt": row.updated_at.isoformat() if row.updated_at else None,
    }


# ── GET /api/disruptions ──────────────────────────────────────────────────────

@router.get("/api/disruptions")
def list_disruptions(status: str | None = None, limit: int = 50) -> dict:
    """List all disruption events, ordered by severity descending."""
    stmt = select(DisruptionEvent).order_by(
        desc(DisruptionEvent.severity_0_100), desc(DisruptionEvent.created_at)
    ).limit(limit)
    if status:
        stmt = select(DisruptionEvent).where(
            DisruptionEvent.status == status.upper()
        ).order_by(desc(DisruptionEvent.severity_0_100)).limit(limit)
    with session_scope() as session:
        rows = session.execute(stmt).scalars().all()
        items = [_event_wire(r) for r in rows]
        return {"disruptions": items, "count": len(items)}


# ── POST /api/disruptions/ingest ──────────────────────────────────────────────

class IngestRequest(BaseModel):
    title: str
    event_type: str = "port_congestion"
    region: str = "Qatar"
    affected_node_id: str | None = None
    severity_0_100: int = Field(50, ge=0, le=100)
    confidence_0_1: float = Field(0.7, ge=0.0, le=1.0)
    p50_delay_hours: float = Field(0.0, ge=0.0)
    p90_delay_hours: float = Field(0.0, ge=0.0)
    ambient_temp_c: float = 38.0
    source_url: str | None = None


@router.post("/api/disruptions/ingest", status_code=201)
def ingest_disruption(body: IngestRequest) -> dict:
    """Validate and record a new disruption signal.

    Deduplicates by affected_node_id if already active. Broadcasts
    DISRUPTION_ALERT on /ws/live.
    """
    new_id = f"EVT-{uuid.uuid4().hex[:6].upper()}"
    with session_scope() as session:
        # Dedup: same node already in an active workflow state
        if body.affected_node_id:
            existing = session.execute(
                select(DisruptionEvent).where(
                    DisruptionEvent.affected_node_id == body.affected_node_id,
                    DisruptionEvent.status.in_(["DETECTED", "SIMULATING", "PENDING_REVIEW"]),
                )
            ).scalars().first()
            if existing:
                return _event_wire(existing)

        row = DisruptionEvent(
            event_id=new_id,
            title=body.title,
            event_type=body.event_type,
            region=body.region,
            affected_node_id=body.affected_node_id,
            severity_0_100=body.severity_0_100,
            confidence_0_1=body.confidence_0_1,
            p50_delay_hours=body.p50_delay_hours,
            p90_delay_hours=body.p90_delay_hours,
            ambient_temp_c=body.ambient_temp_c,
            status="DETECTED",
            source_url=body.source_url,
            provenance="SYNTHETIC",
        )
        session.add(row)
        session.flush()
        wire = _event_wire(row)

    manager.broadcast_threadsafe({"event": "DISRUPTION_ALERT", **wire})
    return wire


# ── POST /api/resilience/simulate ─────────────────────────────────────────────

class SimulateRequest(BaseModel):
    event_id: str


@router.post("/api/resilience/simulate")
def simulate(body: SimulateRequest) -> dict:
    """Run P50/P90 delay-to-RSL simulation for a disruption event.

    Uses shock.evaluate_options() with live shipment/reserve/node data.
    Optionally calls laya.evaluate_shock() (OpenDecider) for a typed
    System-1 read — degrades gracefully if unavailable.

    Transitions: DETECTED/SIMULATING → PENDING_REVIEW.
    """
    with session_scope() as session:
        event_row = session.get(DisruptionEvent, body.event_id)
        if event_row is None:
            raise HTTPException(status_code=404, detail=f"event '{body.event_id}' not found")

        event_row.status = "SIMULATING"
        event_dict = _event_wire(event_row)

        # Load reference data
        nodes = [
            {
                "node_id": n.node_id, "name": n.name, "node_type": n.node_type,
                "available_capacity_kg": n.available_capacity_kg,
                "min_temp_c": n.min_temp_c, "max_temp_c": n.max_temp_c,
            }
            for n in session.execute(select(SupplyNode)).scalars().all()
        ]
        reserves = [
            {
                "reserve_id": r.reserve_id, "node_id": r.node_id,
                "product_id": r.product_id, "on_hand_kg": r.on_hand_kg,
                "daily_demand_kg": r.daily_demand_kg,
                "release_lead_time_hours": r.release_lead_time_hours,
            }
            for r in session.execute(select(StrategicReserve)).scalars().all()
        ]
        local_prod = [
            {
                "producer_id": p.producer_id, "node_id": p.node_id,
                "product_id": p.product_id,
                "baseline_daily_kg": p.baseline_daily_kg,
                "surge_capacity_daily_kg": p.surge_capacity_daily_kg,
                "ramp_up_hours": p.ramp_up_hours,
                "unit_cost_qar_kg": p.unit_cost_qar_kg,
            }
            for p in session.execute(select(LocalProduction)).scalars().all()
        ]

        # Build shipment context from active trucks
        trucks = session.execute(select(Truck)).scalars().all()
        shipments = []
        for truck in trucks:
            if truck.current_batch_id:
                batch = session.get(ProductBatch, truck.current_batch_id)
                if batch:
                    shipments.append({
                        "truck_id": truck.id,
                        "product_id": batch.product_id,
                        "quantity_kg": batch.quantity_kg,
                        "remaining_shelf_life_hours": batch.initial_shelf_life_hours * 0.65,
                    })

        # Deterministic option evaluation
        options = shock_mod.evaluate_options(
            event=event_dict,
            shipments=shipments,
            nodes=nodes,
            reserves=reserves,
            local_prod=local_prod,
        )

        # Optional OpenDecider/Laya System-1 read — fails silently
        laya_result = None
        try:
            client = laya_mod.get_client()
            if client.available:
                laya_result = laya_mod.evaluate_shock(event_dict, options, client)
        except Exception as exc:
            log.debug("Laya/OpenDecider unavailable (%s); skipping System-1 layer", type(exc).__name__)

        # Days of Cover
        total_reserve_kg = sum(float(r.get("on_hand_kg") or 0) for r in reserves)
        total_demand_daily = sum(float(r.get("daily_demand_kg") or 1) for r in reserves)
        total_viable_kg = sum(
            float(s.get("quantity_kg") or 0) for s in shipments
            if float(s.get("remaining_shelf_life_hours") or 0) >= settings.min_retail_rsl_hours
        )
        total_local_surge = sum(
            max(0.0, float(p.get("surge_capacity_daily_kg") or 0) - float(p.get("baseline_daily_kg") or 0))
            for p in local_prod
        )
        doc = shock_mod.days_of_cover(total_viable_kg, total_reserve_kg, total_local_surge, total_demand_daily)

        sim_version = f"shock-v1-{dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S')}"
        result = {
            "eventId": body.event_id,
            "simulationVersion": sim_version,
            "options": options,
            "daysOfCover": doc,
            "openDecider": laya_result,
            "provenance": "OPTIMIZED",
        }
        event_row.simulation_result = result
        event_row.status = "PENDING_REVIEW"
        session.flush()

    manager.broadcast_threadsafe({"event": "DISRUPTION_SIMULATED", "eventId": body.event_id})
    return result


# ── GET /api/resilience/options/{event_id} ────────────────────────────────────

@router.get("/api/resilience/options/{event_id}")
def get_options(event_id: str) -> dict:
    """Return the last simulation result for an event."""
    with session_scope() as session:
        row = session.get(DisruptionEvent, event_id)
        if row is None:
            raise HTTPException(status_code=404, detail=f"event '{event_id}' not found")
        if row.simulation_result is None:
            raise HTTPException(
                status_code=409,
                detail=f"event '{event_id}' not yet simulated — POST /api/resilience/simulate first",
            )
        return row.simulation_result


# ── POST /api/resilience/approve ──────────────────────────────────────────────

class ApproveRequest(BaseModel):
    event_id: str
    option_id: str | None = None
    action_verb: str
    operator_id: str = "operator-1"
    decision: str  # APPROVED | REJECTED
    rationale: str | None = None
    qa_inspected_by: str | None = None


@router.post("/api/resilience/approve")
def approve(body: ApproveRequest) -> dict:
    """Record an operator decision on a disruption response option.

    Validation:
    - DISPOSE and RELEASE_RESERVE require qa_inspected_by when APPROVED.
    - Only PENDING_REVIEW events may be approved.

    Transitions:
    - APPROVED  → EXECUTING  (demo: simulated, labelled as such)
    - REJECTED  → REJECTED

    Broadcasts DISRUPTION_RESOLVED or DISRUPTION_REJECTED on /ws/live.
    """
    decision = body.decision.upper()
    if decision not in ("APPROVED", "REJECTED"):
        raise HTTPException(status_code=422, detail="decision must be APPROVED or REJECTED")

    qa_required_verbs = {"DISPOSE", "RELEASE_RESERVE"}
    if body.action_verb.upper() in qa_required_verbs and decision == "APPROVED":
        if not body.qa_inspected_by:
            raise HTTPException(
                status_code=422,
                detail=f"{body.action_verb} requires qa_inspected_by when approving",
            )

    with session_scope() as session:
        event_row = session.get(DisruptionEvent, body.event_id)
        if event_row is None:
            raise HTTPException(status_code=404, detail=f"event '{body.event_id}' not found")
        if event_row.status not in ("PENDING_REVIEW", "APPROVED"):
            raise HTTPException(
                status_code=409,
                detail=f"event status '{event_row.status}' cannot be approved — must be PENDING_REVIEW",
            )

        sim_result = event_row.simulation_result or {}
        audit = ApprovalAuditLog(
            event_id=body.event_id,
            option_id=body.option_id,
            action_verb=body.action_verb.upper(),
            operator_id=body.operator_id,
            decision_status=decision,
            rationale=body.rationale,
            qa_inspected_by=body.qa_inspected_by,
            simulation_version=sim_result.get("simulationVersion"),
        )
        session.add(audit)

        event_row.status = "EXECUTING" if decision == "APPROVED" else "REJECTED"
        session.flush()
        audit_id = audit.id

    ws_event = "DISRUPTION_RESOLVED" if decision == "APPROVED" else "DISRUPTION_REJECTED"
    manager.broadcast_threadsafe({
        "event": ws_event,
        "eventId": body.event_id,
        "actionVerb": body.action_verb.upper(),
        "decision": decision,
        "operatorId": body.operator_id,
        "note": "SIMULATED EXECUTION — not a real operation" if decision == "APPROVED" else None,
    })

    return {
        "auditId": audit_id,
        "eventId": body.event_id,
        "status": "EXECUTING" if decision == "APPROVED" else "REJECTED",
        "actionVerb": body.action_verb.upper(),
        "decision": decision,
        "nextStage": "VERIFYING" if decision == "APPROVED" else "CLOSED",
        "note": "SIMULATED EXECUTION — not a real operation" if decision == "APPROVED" else None,
    }
