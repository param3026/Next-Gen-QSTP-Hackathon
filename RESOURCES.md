# Resources & Sources

All external resources, datasets, APIs, models, and libraries used in the
**GCC Food Resilience Intelligence Platform** (QSTP Hackathon — Track 01:
Food Security & Supply Resilience).

---

## Decision & AI Models

| Resource | URL | Licence | Notes |
|---|---|---|---|
| **OpenDecider** (open System-1 decision engine) | https://github.com/manjunathshiva/opendecider | Apache 2.0 | Drop-in for Laya; same `/v1/systemone` wire protocol |
| OpenDecider nano (0.8 GB, CPU) | https://huggingface.co/manjunathshiva/opendecider-nano | Apache 2.0 | Stage 1 — runs on CPU |
| OpenDecider small (4B, GGUF) | https://huggingface.co/manjunathshiva/opendecider-small | Apache 2.0 | Stage 2 — RTX 5060/5070 |
| OpenDecider small GGUF (Ollama / LM Studio) | https://huggingface.co/manjunathshiva/opendecider-small-GGUF | Apache 2.0 | Quantised; works with Ollama already installed |
| Laya (Convai Innovations, original Jev endpoint) | https://huggingface.co/convaiinnovations/laya | Apache 2.0 | Existing backend integration; `laya/` Docker service |
| Qwen2.5-7B-Instruct (Stage 2 LLM explainer) | https://huggingface.co/Qwen/Qwen2.5-7B-Instruct | Apache 2.0 | Used by `training/train_models.py` on RTX 5060 |
| Llama-3.1-8B-Instruct (Stage 2 alt LLM) | https://huggingface.co/meta-llama/Meta-Llama-3.1-8B-Instruct | Llama 3.1 Community | Fallback option in `training/` |

---

## Free Live APIs (integrated into `backend/connectors/`)

| API | Endpoint | Key needed? | Used for |
|---|---|---|---|
| **GDELT DOC 2.0** | `https://api.gdeltproject.org/api/v2/doc/doc` | No | Geopolitical disruption news signal |
| **ReliefWeb** | `https://api.reliefweb.int/v1/disasters` | No | Humanitarian / supply disruption alerts |
| **Open-Meteo Forecast** | `https://api.open-meteo.com/v1/forecast` | No | Live corridor ambient temperature; `heat_by_hour.csv` fallback |
| **NASA POWER** | `https://power.larc.nasa.gov/api/temporal/hourly/point` | No | Historical ambient heat profiles |
| **OSRM** (OpenStreetMap routing) | `https://router.project-osrm.org/` | No | Reroute ETA calculations |
| **Overpass API** (OSM) | `https://overpass-api.de/api/interpreter` | No | GCC road network queries |
| **GeoNames** | `http://api.geonames.org/` | Free account | Place name geocoding |
| **IMF PortWatch** | `https://portwatch.imf.org/` (ArcGIS / CSV) | No | Port congestion / vessel traffic |
| **OpenRouter** (free-tier LLM) | `https://openrouter.ai/api/v1` | Free key | `llm.py` explainer; set `OPENROUTER_API_KEY` in `.env` |
| **Groq** (free-tier LLM) | `https://api.groq.com/openai/v1` | Free key | Alternative to OpenRouter |

---

## Stage 2 Training Datasets (download scripts in `training/`)

All datasets are open-source / openly licensed. Download only on the
**RTX 5060 machine** (`training/download_datasets.py`).

| Dataset | URL | Licence | Notes |
|---|---|---|---|
| IMF PortWatch data | https://portwatch.imf.org/ | Open | Port vessel traffic, delays |
| GDELT 2.0 event database | https://gdeltproject.org/data.html | Open | Geopolitical event corpus |
| Supply chain disruption events | https://huggingface.co/datasets/alerterra/supply_chain_disruptions | CC BY 4.0 | Labelled disruption training set |
| Supply chain analysis | https://huggingface.co/datasets/IdoTreibatch/supply-chain-analysis-assignment | CC BY 4.0 | Supply chain Q&A |
| Vaccine cold chain (temperature logs) | https://huggingface.co/datasets/electricsheepafrica/vaccine-cold-chain | CC BY 4.0 | Cold-chain temperature profiles |
| AI Supply Chain Disruption Prediction | https://github.com/Jayabari/AI-Powered-Supply-Chain-Disruption-Prediction-Resilience-Intelligence-Platform | MIT | Reference architecture |
| Shelf-life prediction (CBC) | https://github.com/aaronadalja/shelf-life-CBC | MIT | Shelf-life regression examples |
| Food freshness dataset | https://www.kaggle.com/datasets/ulnnproject/food-freshness-dataset | Kaggle | Freshness classification data |
| FAO Food Loss & Waste | https://www.fao.org/platform-food-loss-waste/flw-data/en/ | CC BY-NC-SA 4.0 | **Non-commercial only** — keep out of commercial configs |

---

## Core Technology Stack

### Backend
| Library | Version | URL |
|---|---|---|
| FastAPI | latest | https://fastapi.tiangolo.com/ |
| SQLAlchemy 2 | ≥2.0 | https://www.sqlalchemy.org/ |
| Pydantic v2 + pydantic-settings | ≥2.0 | https://docs.pydantic.dev/ |
| Uvicorn (ASGI server) | latest | https://www.uvicorn.org/ |
| httpx (async HTTP) | latest | https://www.python-httpx.org/ |
| Paho MQTT | latest | https://github.com/eclipse/paho.mqtt.python |
| PostgreSQL + TimescaleDB | 15 / 2.x | https://www.timescale.com/ |
| Redis | 7 | https://redis.io/ |
| OpenDecider (System-1) | ≥0.2 | https://github.com/manjunathshiva/opendecider |

### Frontend
| Library | Version | URL |
|---|---|---|
| React 19 + TypeScript | 19 / 5.x | https://react.dev/ |
| Vite | 5.x | https://vitejs.dev/ |
| Tailwind CSS v4 | 4.x | https://tailwindcss.com/ |
| Framer Motion | 14.x | https://www.framer.com/motion/ |
| TanStack Query (React Query) | 5.x | https://tanstack.com/query |
| React Router | 6.x | https://reactrouter.com/ |
| Recharts | 2.x | https://recharts.org/ |
| Leaflet + React-Leaflet | 1.9 / 4.x | https://leafletjs.com/ |
| Axios | 1.x | https://axios-http.com/ |

### Infrastructure
| Tool | URL |
|---|---|
| Docker + Docker Compose | https://www.docker.com/ |
| Eclipse Mosquitto (MQTT broker) | https://mosquitto.org/ |
| Ollama (local model runner) | https://ollama.com/ |

### Fonts (Google Fonts — open licence)
| Font | URL | Used for |
|---|---|---|
| Space Grotesk | https://fonts.google.com/specimen/Space+Grotesk | Display headings |
| Plus Jakarta Sans | https://fonts.google.com/specimen/Plus+Jakarta+Sans | Body text |
| IBM Plex Mono | https://fonts.google.com/specimen/IBM+Plex+Mono | Metrics, provenance pills, telemetry |

---

## Science & Standards References

| Reference | Notes |
|---|---|
| **Arrhenius deterioration model** | Used in `backend/intelligence/features.py` and `shock.py` for Remaining Shelf Life calculations. Standard food science formula: `k(T) = k_ref · exp(Ea/R · (1/T_ideal − 1/T))` |
| **FAO (2013) Food Wastage Footprint** | CO₂e per kg food wasted: `2.5 kg CO₂e / kg` (global average). Used in `foodloss.py`. |
| **HACCP temperature guidelines** | Chilled poultry: 0–4 °C. Chilled dairy: 2–6 °C. Used for `safe_min_temp_c` / `safe_max_temp_c` in `products.csv`. |
| **P50 / P90 probabilistic delay banding** | Standard supply-chain risk practice. Delay durations are PREDICTED, never deterministic. |
| **Qatar National Food Security Strategy** | Context for strategic reserve (`RES-USL`) and local production (`FRM-BLD`) nodes. |

---

## Prior Work This Project Extends

| Project | URL | Notes |
|---|---|---|
| **Thermal Trace** (previous hackathon) | This repository (`main` branch history) | The cold-chain logistics base this platform was built on top of |
| Reboot-The-Earth Cold Chain Logistics | Private repo (same team) | Original person-split architecture; `legacy/` folder contains historical code |

---

## Hackathon Context

- **Event:** QSTP Next-Gen Hackathon
- **Track 01:** Food Security & Supply Resilience
- **Challenge:** "How might technology help the GCC anticipate, absorb and recover from geopolitical supply shocks, so that safe, affordable food keeps reaching people?"
- **Focus areas:** Early warning & risk intelligence · Supply chain visibility & rerouting · Smart reserves & inventory · Local production technology · Food loss & redistribution

---

> All synthetic seed data in `data/` is clearly labelled `provenance=SYNTHETIC`.
> No value is presented as a real measurement, certified threshold, or official
> government figure. FAO data is non-commercial only — keep out of commercial configs.
