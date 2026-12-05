"""Fictional dispatch ledger for the embedded dashboard demonstration."""
import datetime as dt

from sqlalchemy import select

from .config import settings
from .models import SimulationRun, Truck


def projection(session):
    now = dt.datetime.now(dt.timezone.utc)
    today = now.date()
    days = {}
    # Stable daily fixtures: each pair is kilograms discarded and recovered.
    losses = (16, 22, 14, 30, 19, 11, 17, 26, 13, 21, 18, 12, 25, 15)
    recovered = (90, 120, 74, 150, 98, 64, 84, 142, 76, 116, 94, 70, 130, 86)
    for offset in reversed(range(settings.food_loss_series_days)):
        day = today - dt.timedelta(days=offset)
        index = day.toordinal() % len(losses)
        days[day] = [losses[index], recovered[index]]
    active = set()
    receipts = 0
    fleet = set(session.scalars(select(Truck.id)))
    for run in session.scalars(select(SimulationRun).where(SimulationRun.scenario != "NORMAL")):
        start = run.started_at.replace(tzinfo=dt.timezone.utc)
        end = run.stopped_at.replace(tzinfo=dt.timezone.utc) if run.stopped_at else now
        targets = {run.truck_id} & fleet if run.truck_id else fleet
        if run.status == "running":
            active.update(targets)
        # Each dispatch recovers a bounded demo consignment in 3-second steps.
        steps = min(120, max(0, int((end - start).total_seconds()) // 3 + 1))
        if start.date() in days:
            units = steps * len(targets)
            days[start.date()][0] += units
            days[start.date()][1] += 3 * units
            receipts += 3 * units
    series = [dict(date=d.isoformat(), lostKg=l, predictedLostKg=l+s) for d,(l,s) in days.items()]
    lost = sum(point[0] for point in days.values())
    saved = sum(point[1] for point in days.values())
    transported = 42000 + receipts
    summary = dict(period="Demo ledger · 14 days", transportedKg=transported, atRiskKg=lost+saved,
                   lostKg=lost, savedKg=saved, lossRatePercent=100*lost/transported,
                   preventedLossPercent=100*saved/(saved+lost), estimatedFinancialLoss=lost*28,
                   estimatedFinancialLossPrevented=saved*28, co2AvoidedKg=saved*settings.co2e_kg_per_kg_food,
                   recoveredInventoryKg=receipts, activeRiskIds=sorted(active), provenance="SYNTHETIC")
    return summary, series
