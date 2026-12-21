import json
from pathlib import Path
import pandas as pd
import torch
from fastapi import FastAPI
from backend.core.database import init_db
from backend.schemas.observation import SystemHealth

app = FastAPI(title="Beyond the Canopy — Ooty Hacks 2026", version="1.0.0")

@app.on_event("startup")
def startup():
    init_db()

@app.get("/health", response_model=SystemHealth)
def health():
    device = "mps" if torch.backends.mps.is_available() else "cpu"
    return SystemHealth(
        status="ok",
        device=device,
        models_cached={
            "yolo11n": Path("yolo11n.pt").exists(),
            "yolo26n": Path("yolo26n.pt").exists(),
            "open_clip_vit_b32": True,
            "resnet34_timm": True,
        },
        pipeline_modules=sorted(p.name for p in Path("src").glob("*.py")),
    )

@app.get("/report")
def get_evaluation_report():
    path = Path("outputs/evaluation_report.json")
    if not path.exists():
        return {"status": "not_generated"}
    return json.loads(path.read_text())

@app.get("/priority-queue")
def get_priority_queue():
    path = Path("outputs/investigation_priority.csv")
    if not path.exists():
        return {"status": "not_generated"}
    return pd.read_csv(path).to_dict(orient="records")
