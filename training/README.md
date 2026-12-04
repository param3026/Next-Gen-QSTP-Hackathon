# Training — Stage 2 (RTX 5060/5070, 32 GB RAM)

Run these scripts **only** on the friend's laptop with the NVIDIA RTX 5060 or 5070 GPU.
Do NOT execute on the demo machine (no heavy GPU or model weights needed for Stage 1).

## Setup

```bash
# 1. Create a fresh Python 3.11 environment
python -m venv .venv-gpu
.venv-gpu/Scripts/activate   # Windows
# source .venv-gpu/bin/activate  # Linux/Mac

# 2. Install GPU dependencies
pip install -r training/requirements-gpu.txt

# 3. Download the training datasets
python training/download_datasets.py

# 4. Train / calibrate the models
python training/train_models.py
```

## Models

| Model | Purpose | VRAM |
|---|---|---|
| `opendecider-small` (Qwen3-4B LoRA) | Shock-to-Shelf typed decisions | ~6 GB |
| `LightGBM` delay model | P50/P90 corridor delay prediction | CPU |
| `opendecider-nano` (CPU) | Stage 1 fallback — already running | 0 GB |

## Run OpenDecider (Stage 2)

```bash
pip install "opendecider[small]"
opendecider serve --model manjunathshiva/opendecider-small --port 8100
```

Point the backend at it: `CC_LAYA_URL=http://<rtx-laptop-ip>:8100`

## Notes

- The LightGBM delay model is trained on IMF PortWatch + GDELT event data.
- Fine-tuning opendecider-small requires the `peft` and `transformers` packages.
- All training uses open-source data only (see `download_datasets.py` for sources).
- FAO Food Loss data is CC BY-NC-SA — excluded from commercial configurations.
