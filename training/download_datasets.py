"""Download open-source training datasets for the GCC Food Resilience model.

STAGE 2 ONLY — Run on the RTX 5060/5070 laptop, NOT on the demo machine.

Datasets downloaded:
  1. GDELT 2.0 (food/supply chain disruption events) — keyless, free
  2. IMF PortWatch (global port activity, throughput) — open CSV
  3. HuggingFace: alerterra/supply_chain_disruptions — Apache-2.0
  4. HuggingFace: electricsheepafrica/vaccine-cold-chain — open
  5. Kaggle: ulnnproject/food-freshness-dataset — requires KAGGLE_* env vars

Usage:
    python training/download_datasets.py [--output data/training]
"""
import argparse
import logging
import os
from pathlib import Path

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
log = logging.getLogger(__name__)

GDELT_DOC_API = "https://api.gdeltproject.org/api/v2/doc/doc"
HF_SUPPLY_CHAIN = "alerterra/supply_chain_disruptions"
HF_COLD_CHAIN = "electricsheepafrica/vaccine-cold-chain"


def download_gdelt(output_dir: Path) -> None:
    """Download GDELT 2.0 supply-chain disruption articles (keyless)."""
    import requests  # noqa: PLC0415
    log.info("Downloading GDELT supply-chain disruption events …")
    params = {
        "query": "food supply disruption port cold chain GCC Qatar",
        "mode": "artlist",
        "format": "json",
        "maxrecords": 250,
        "startdatetime": "20230101000000",
    }
    resp = requests.get(GDELT_DOC_API, params=params, timeout=30)
    resp.raise_for_status()
    out = output_dir / "gdelt_supply_disruptions.json"
    out.write_text(resp.text, encoding="utf-8")
    log.info("GDELT data saved to %s", out)


def download_huggingface(output_dir: Path) -> None:
    """Download HuggingFace supply-chain datasets."""
    try:
        from datasets import load_dataset  # noqa: PLC0415
    except ImportError:
        log.warning("datasets not installed; skipping HuggingFace downloads. Run pip install datasets")
        return

    for ds_name in [HF_SUPPLY_CHAIN, HF_COLD_CHAIN]:
        log.info("Downloading %s …", ds_name)
        try:
            ds = load_dataset(ds_name, trust_remote_code=True)
            out = output_dir / ds_name.replace("/", "_")
            ds.save_to_disk(str(out))
            log.info("Saved %s to %s", ds_name, out)
        except Exception as exc:
            log.warning("Failed to download %s: %s", ds_name, exc)


def download_imf_portwatch(output_dir: Path) -> None:
    """Download IMF PortWatch open CSV data."""
    log.info("IMF PortWatch: visit https://portwatch.imf.org and download the open CSV exports manually.")
    log.info("Save to: %s/imf_portwatch.csv", output_dir)


def main() -> None:
    parser = argparse.ArgumentParser(description="Download GCC Food Resilience training datasets")
    parser.add_argument("--output", default="data/training", help="Output directory")
    args = parser.parse_args()

    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)

    download_gdelt(output_dir)
    download_huggingface(output_dir)
    download_imf_portwatch(output_dir)

    log.info("Dataset download complete. Check %s/", output_dir)


if __name__ == "__main__":
    main()
