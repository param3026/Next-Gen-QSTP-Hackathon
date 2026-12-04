"""Train and calibrate the GCC Food Resilience ML models.

STAGE 2 ONLY — Run on the RTX 5060/5070 laptop with 32 GB RAM.
Do NOT run on the demo machine.

Models trained:
  1. LightGBM delay prediction — P50/P90 corridor delay from disruption features
  2. OpenDecider fine-tune — calibrate opendecider-small on cold-chain decisions

Usage:
    python training/train_models.py [--data data/training] [--output models/]
"""
import argparse
import logging
from pathlib import Path

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
log = logging.getLogger(__name__)


# ── LightGBM Delay Model ─────────────────────────────────────────────────────

def train_delay_model(data_dir: Path, output_dir: Path) -> None:
    """Calibrate a LightGBM model to predict P50/P90 disruption delay hours.

    Features: event_type, severity, region, affected_node_type, ambient_temp_c,
              port_throughput_index (from PortWatch), gdelt_tone, day_of_week.
    Targets:  p50_delay_hours, p90_delay_hours.
    """
    try:
        import lightgbm as lgb  # noqa: PLC0415
        import pandas as pd  # noqa: PLC0415
    except ImportError:
        log.warning("lightgbm / pandas not installed; skipping delay model training.")
        return

    log.info("Training LightGBM delay prediction model …")
    # TODO: Load preprocessed features from data_dir/features.parquet
    # This is a stub — replace with actual feature engineering once
    # download_datasets.py has been run on the RTX machine.
    log.info("Stub: implement feature engineering from GDELT + PortWatch data.")
    log.info("Save trained model to %s/lgb_delay_model.txt", output_dir)


# ── OpenDecider Fine-Tuning ───────────────────────────────────────────────────

def finetune_opendecider(data_dir: Path, output_dir: Path) -> None:
    """Fine-tune opendecider-small on cold-chain supply disruption decisions.

    Uses PEFT LoRA to adapt the base checkpoint to the SHOCK_TRIAGE_QUESTIONS
    schema defined in backend/intelligence/laya.py.

    Training data format: JSONL with {"state": "...", "answers": {"shock_action": {...}, ...}}
    """
    try:
        from opendecider import load  # noqa: PLC0415
    except ImportError:
        log.warning("opendecider[small] not installed. Run: pip install 'opendecider[small]'")
        return

    log.info("Fine-tuning opendecider-small on cold-chain decisions …")
    log.info("Base model: manjunathshiva/opendecider-small")
    log.info("LoRA rank: 16, target_modules: q_proj, v_proj")
    log.info("Training data: %s/cold_chain_decisions.jsonl", data_dir)
    log.info("")
    log.info("Stub: generate labeled training examples from disruption_events.csv")
    log.info("and expert annotations, then run PEFT fine-tuning loop.")
    log.info("Save adapter to %s/opendecider-coldchain-adapter/", output_dir)
    log.info("")
    log.info("Once adapter is saved, run opendecider serve with the adapter:")
    log.info("  opendecider serve --model manjunathshiva/opendecider-small")
    log.info("  --lora-adapter %s/opendecider-coldchain-adapter/ --port 8100", output_dir)


# ── Main ─────────────────────────────────────────────────────────────────────

def main() -> None:
    parser = argparse.ArgumentParser(description="Train GCC Food Resilience ML models (Stage 2)")
    parser.add_argument("--data", default="data/training", help="Training data directory")
    parser.add_argument("--output", default="models", help="Output directory for trained models")
    args = parser.parse_args()

    data_dir = Path(args.data)
    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)

    if not data_dir.exists():
        log.error("Data directory %s not found. Run download_datasets.py first.", data_dir)
        return

    train_delay_model(data_dir, output_dir)
    finetune_opendecider(data_dir, output_dir)

    log.info("Training complete. Models saved to %s/", output_dir)


if __name__ == "__main__":
    main()
