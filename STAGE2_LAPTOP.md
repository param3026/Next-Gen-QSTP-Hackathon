# Stage 2 — RTX 5060 Laptop Setup & Training Guide
## HISN | حصن — Gulf Food Resilience Platform

This file is the complete handoff for the **32 GB RAM + NVIDIA RTX 5060/5070** machine.
Run every command in order. Do not skip sections.

---

## 0. Prerequisites Check

```bash
# Verify GPU
nvidia-smi
# Should show: RTX 5060/5070, CUDA version ≥ 12.1

# Python
python --version  # needs 3.10+

# Check RAM
wmic OS get TotalVisibleMemorySize  # Windows
# or: free -h  # Linux

# Check disk (need ~80 GB free)
df -h .
```

---

## 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/Next-Gen-QSTP-Hackathon.git
cd Next-Gen-QSTP-Hackathon
```

> Replace `<your-username>` with your actual GitHub username after pushing from the main laptop.

---

## 2. Create Python Environment

```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/Mac:
source .venv/bin/activate

# Install main backend dependencies
pip install -r requirements.txt  # or: pip install fastapi uvicorn sqlalchemy pydantic pydantic-settings httpx redis paho-mqtt

# Install GPU training dependencies
pip install -r training/requirements-gpu.txt
```

`training/requirements-gpu.txt` installs:
- PyTorch (CUDA 12.1)
- Transformers + PEFT (LoRA fine-tuning)
- LightGBM + XGBoost
- Datasets (HuggingFace)
- OpenDecider small (4B model)
- vLLM (optional, for fast inference)

---

## 3. Download All Training Datasets

```bash
python training/download_datasets.py
```

This script downloads to `training/datasets/`:

| Dataset | Size | Purpose |
|---------|------|---------|
| IMF PortWatch vessel traffic | ~500 MB | Port disruption delay model |
| GDELT 2.0 event corpus | ~2 GB | Geopolitical disruption detection |
| `alerterra/supply_chain_disruptions` (HuggingFace) | ~50 MB | Disruption classification training |
| `IdoTreibatch/supply-chain-analysis-assignment` (HuggingFace) | ~20 MB | Supply chain Q&A |
| `electricsheepafrica/vaccine-cold-chain` (HuggingFace) | ~30 MB | Cold-chain temperature profiles |
| `shelf-life-CBC` (GitHub) | ~10 MB | Shelf-life regression examples |
| Food freshness dataset (Kaggle) | ~200 MB | Freshness classification |

**Kaggle datasets need a Kaggle API key:**
```bash
# Get from: https://www.kaggle.com/settings → API → Create New Token
# Place kaggle.json in ~/.kaggle/kaggle.json
pip install kaggle
kaggle datasets download ulnnproject/food-freshness-dataset -p training/datasets/
```

---

## 4. Train / Calibrate the Models

```bash
python training/train_models.py
```

This runs in order:

### 4a. LightGBM Delay Predictor
Trains on IMF PortWatch + GDELT data to predict `p50_delay_hours` and `p90_delay_hours` from disruption signals.
- Output: `training/models/delay_predictor.lgb`
- Runtime: ~15 minutes
- RAM: ~4 GB

### 4b. OpenDecider Small (Fine-tune on cold-chain decisions)
Fine-tunes `manjunathshiva/opendecider-small` with LoRA on the cold-chain decision dataset.
- Base model: `Qwen/Qwen2.5-7B-Instruct` (OpenDecider-small is a LoRA adapter)
- Adapter output: `training/models/opendecider-coldchain/`
- Runtime: ~2–4 hours on RTX 5060
- VRAM: ~8 GB (Q4 quantised base)
- RAM: ~16 GB

### 4c. Shelf-Life Regression
Trains a LightGBM model to predict remaining shelf life from temperature history.
- Output: `training/models/shelf_life_model.lgb`
- Runtime: ~5 minutes

---

## 5. Serve OpenDecider (Stage 2 — 4B Model)

```bash
# Option A: PyTorch direct (best accuracy)
pip install "opendecider[small]"
opendecider serve --model training/models/opendecider-coldchain --port 8100

# Option B: Ollama GGUF (fastest, lowest VRAM)
ollama pull hf.co/manjunathshiva/opendecider-small-GGUF:Q8_0
pip install "opendecider[serve]"
opendecider serve --model "ollama:hf.co/manjunathshiva/opendecider-small-GGUF:Q8_0" --port 8100

# Option C: vLLM (highest throughput, needs LoRA)
pip install vllm
# Download base model
huggingface-cli download Qwen/Qwen2.5-7B-Instruct-2507 --local-dir qwen-base
vllm serve Qwen/Qwen2.5-7B-Instruct-2507 \
  --enable-lora \
  --max-lora-rank 16 \
  --max-logprobs 20 \
  --max-model-len 4096 \
  --lora-modules opendecider-small=./training/models/opendecider-coldchain

# Then connect opendecider client:
# opendecider serve --model "openai:opendecider-small" --base-url http://localhost:8000/v1 --port 8100
```

---

## 6. Run the Full Platform

### Start all services in order:

**Terminal 1 — OpenDecider (Stage 2 model):**
```bash
make opendecider-stage2
# or manually:
opendecider serve --model manjunathshiva/opendecider-small --port 8100
```

**Terminal 2 — Backend (dev mode, SQLite):**
```bash
make dev-backend
# or manually:
export CC_DATABASE_URL="sqlite:///./dev_coldchain.db"
export CC_TIMESCALE_ENABLED=false
export CC_REDIS_URL="redis://127.0.0.1:1/0"
python -m uvicorn backend.main:app --port 8000 --reload
```

**Terminal 3 — Frontend:**
```bash
make dev-web
# or manually:
cd frontend && npm install && npm run dev
```

**Terminal 4 — Simulator (optional, generates live telemetry):**
```bash
make dev-sim
# or manually:
python sensor-simulator/simulator.py
```

App opens at: **http://localhost:5173**
API docs at: **http://localhost:8000/docs**
OpenDecider health: **http://localhost:8100/health**

---

## 7. Run the Demo Scenario

```bash
# Reset all trucks to NORMAL state
make reset

# Trigger a refrigeration failure on T102 (the port truck)
make scenario SCENARIO=REFRIGERATION_FAILURE TRUCK=T102

# Then in the browser:
# 1. Open /disruptions
# 2. Click "+ Ingest Alert" to add a Hamad Port disruption
# 3. Click "Run Simulation"
# 4. Select REROUTE and Approve
```

---

## 8. Run Tests

```bash
make test
# Should output: 31 passed
```

---

## 9. Connect PostgreSQL + Redis (Production Setup)

For the full Docker stack instead of SQLite:

```bash
# Install Docker Desktop first
make demo
# Starts: PostgreSQL, Redis, Mosquitto, Laya, Backend, Simulator, Frontend

# Check all services running:
make status
```

---

## 10. Connect Live APIs (Optional Keys)

Set these in a `.env` file (copy from `.env.example`):

```bash
cp .env.example .env
# Edit .env:
```

| Variable | Service | Get from |
|----------|---------|---------|
| `OPENROUTER_API_KEY` | OpenRouter LLM explainer | https://openrouter.ai → free tier |
| `CC_GROQ_API_KEY` | Groq fast LLM (optional) | https://console.groq.com → free |
| `KAGGLE_USERNAME` + `KAGGLE_KEY` | Kaggle datasets | https://www.kaggle.com/settings |

**Free APIs that need NO key** (already wired in `backend/connectors/`):
- GDELT DOC 2.0: `https://api.gdeltproject.org/api/v2/doc/doc`
- ReliefWeb: `https://api.reliefweb.int/v1/disasters`
- Open-Meteo: `https://api.open-meteo.com/v1/forecast`
- NASA POWER: `https://power.larc.nasa.gov/api/temporal/hourly/point`
- OSRM routing: `https://router.project-osrm.org/`
- IMF PortWatch: `https://portwatch.imf.org/`

---

## 11. File Map (What's What)

```
backend/
  intelligence/
    opendecider.py    ← OpenDecider System-1 client + SHOCK_TRIAGE_QUESTIONS
    shock.py          ← P50/P90 RSL math + 6 response option evaluator
    features.py       ← Arrhenius deterioration (DO NOT MODIFY)
    llm.py            ← OpenRouter/Groq LLM explainer (System-2)
  routers/
    resilience.py     ← 5 disruption/resilience API endpoints
  models.py           ← All DB tables including 5 new Shock-to-Shelf models
  config.py           ← All CC_* tunables

frontend/src/
  pages/
    Disruptions.tsx   ← HITL Supply Shock Response page (the new feature)
  api/hooks/
    useDisruptions.ts ← 4 React Query hooks for the disruption API

data/
  disruption_events.csv    ← 4 seeded disruption scenarios
  supply_nodes.csv          ← 8 Qatar supply nodes (port, warehouses, etc.)
  corridors.csv             ← 7 cold corridors with shock delay bands
  strategic_reserves.csv    ← Umm Salal strategic reserve
  local_production.csv      ← Al Khor dairy/poultry producer
  response_options.csv      ← 6 response options × 4 events
  shock_to_shelf_schema.json← JSON schema for all 7 shock tables

training/
  README.md               ← This guide (shorter version)
  requirements-gpu.txt    ← All GPU deps
  download_datasets.py    ← Downloads all training data
  train_models.py         ← Full training pipeline
```

---

## 12. All Resources Used

### Decision Models
| Model | URL | Licence | Use |
|-------|-----|---------|-----|
| OpenDecider nano (CPU, 0.8 GB) | https://huggingface.co/manjunathshiva/opendecider-nano | Apache 2.0 | Stage 1 (main laptop) |
| OpenDecider small (4B, GPU) | https://huggingface.co/manjunathshiva/opendecider-small | Apache 2.0 | Stage 2 (this laptop) |
| OpenDecider small GGUF | https://huggingface.co/manjunathshiva/opendecider-small-GGUF | Apache 2.0 | Ollama option |
| Qwen2.5-7B-Instruct (base for LoRA) | https://huggingface.co/Qwen/Qwen2.5-7B-Instruct | Apache 2.0 | Fine-tuning base |
| OpenDecider GitHub | https://github.com/manjunathshiva/opendecider | Apache 2.0 | Full source |

### Free Live APIs
| API | Endpoint | Use in platform |
|-----|----------|----------------|
| GDELT DOC 2.0 | https://api.gdeltproject.org/api/v2/doc/doc | Geopolitical disruption news |
| ReliefWeb | https://api.reliefweb.int/v1/disasters | Humanitarian alerts |
| Open-Meteo | https://api.open-meteo.com/v1/forecast | Live ambient temperature |
| NASA POWER | https://power.larc.nasa.gov/api/temporal/hourly/point | Historical heat profiles |
| OSRM (OpenStreetMap) | https://router.project-osrm.org/ | Reroute ETA calculations |
| IMF PortWatch | https://portwatch.imf.org/ | Port congestion / vessel traffic |

### Training Datasets
| Dataset | URL | Licence |
|---------|-----|---------|
| IMF PortWatch data | https://portwatch.imf.org/ | Open |
| GDELT 2.0 events | https://gdeltproject.org/data.html | Open |
| Supply chain disruptions | https://huggingface.co/datasets/alerterra/supply_chain_disruptions | CC BY 4.0 |
| Supply chain analysis | https://huggingface.co/datasets/IdoTreibatch/supply-chain-analysis-assignment | CC BY 4.0 |
| Vaccine cold chain | https://huggingface.co/datasets/electricsheepafrica/vaccine-cold-chain | CC BY 4.0 |
| AI Supply Chain Disruption | https://github.com/Jayabari/AI-Powered-Supply-Chain-Disruption-Prediction-Resilience-Intelligence-Platform | MIT |
| Shelf-life CBC | https://github.com/aaronadalja/shelf-life-CBC | MIT |
| Food freshness | https://www.kaggle.com/datasets/ulnnproject/food-freshness-dataset | Kaggle |
| **FAO Food Loss & Waste** | https://www.fao.org/platform-food-loss-waste/ | **CC BY-NC-SA — non-commercial ONLY** |

### Core Tech Stack
| Layer | Technology | Version |
|-------|-----------|---------|
| Backend API | FastAPI + Uvicorn | latest |
| Database | SQLAlchemy 2 + SQLite (dev) / PostgreSQL (prod) | 2.0 |
| Config | Pydantic-settings | 2.x |
| MQTT | Paho-MQTT | latest |
| Frontend | React 19 + Vite + TypeScript | 19/5.x |
| Styling | Tailwind CSS v4 | 4.x |
| Animation | Framer Motion | 14.x |
| Data fetching | TanStack Query | 5.x |
| Map | Leaflet + React-Leaflet | 4.x |
| Charts | Recharts | 2.x |
| Infrastructure | Docker + Docker Compose | — |
| MQTT Broker | Eclipse Mosquitto | — |
| Local model runner | Ollama | 0.35+ |

### Fonts (all open licence)
| Font | URL | Used for |
|------|-----|---------|
| Space Grotesk | https://fonts.google.com/specimen/Space+Grotesk | Display headings |
| Plus Jakarta Sans | https://fonts.google.com/specimen/Plus+Jakarta+Sans | Body text |
| IBM Plex Mono | https://fonts.google.com/specimen/IBM+Plex+Mono | Telemetry metrics, provenance pills |

---

## 13. Hackathon Context

**Event:** QSTP Next-Gen Hackathon  
**Track 01:** Food Security & Supply Resilience  
**Problem:** "How might technology help the GCC anticipate, absorb and recover from geopolitical supply shocks, so that safe, affordable food keeps reaching people?"  
**Focus areas covered:** Early warning & risk intelligence · Supply chain visibility & rerouting · Smart reserves & inventory · Local production technology · Food loss & redistribution  

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `CUDA out of memory` | Use `--load-in-4bit` or switch to GGUF Ollama option |
| `opendecider serve` hangs on model download | Models are ~800 MB (nano) / ~4 GB (small). Pre-download with `huggingface-cli download manjunathshiva/opendecider-small` |
| Port 8100 already in use | `netstat -ano \| findstr :8100` → kill that PID |
| `redis.exceptions.ConnectionError` | Expected — backend falls back to in-process cache automatically |
| Frontend shows blank page | Check browser console (F12). Most common cause: backend not running on expected port |
| `make demo` fails | Run `make dev-nobroker` instead — no Docker required |

---

*All seed data in `data/` is SYNTHETIC. No values represent certified food-safety measurements.*
