"""Gradio Space entry point. The React production bundle is built before upload."""
import os
from pathlib import Path

import uvicorn

ROOT = Path(__file__).resolve().parent
os.environ.setdefault("CC_STATIC_DIR", str(ROOT / "frontend" / "dist"))
database = os.getenv("DATABASE_URL") or "sqlite:///./coldchain.db"
if database.startswith(("postgres://", "postgresql://")):
    database = "postgresql+psycopg://" + database.split("://", 1)[1]
os.environ.setdefault("CC_DATABASE_URL", database)
os.environ.setdefault("CC_EMBEDDED_SIM", "true")
os.environ.setdefault("CC_TIMESCALE_ENABLED", "false")

from backend.main import app

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=7860)
