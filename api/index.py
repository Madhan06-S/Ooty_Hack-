"""Stateless FastAPI entry point for Vercel. The offline API retains local storage."""
import os
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"

import json
from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi import FastAPI, File, Form, HTTPException, UploadFile

ROOT = Path(__file__).resolve().parents[1]
MISSION = ROOT / "outputs" / "mission"
RESEARCH = ROOT / "outputs" / "research"
REQUIRED = {"sites.csv", "species.csv", "habitat_by_wave.csv", "surveys.csv", "detector_outputs.csv"}
app = FastAPI(title="Beyond the Canopy", version="2.0.0")


@app.get("/health")
@app.get("/api/health")
def health():
    return {"status": "ok", "device": "cpu", "storage": "request-only",
            "model": "Visit evidence + calibrated logistic regression", "yolo_available": False}


@app.get("/api/benchmark")
def benchmark():
    legacy = json.loads((RESEARCH / "occupancy_benchmark.json").read_text())
    hosted = json.loads((MISSION / "benchmark.json").read_text())
    hosted["nested_validation"] = json.loads((MISSION / "nested_validation.json").read_text())
    hosted["offline_benchmark"] = legacy
    return hosted


@app.get("/report")
def report():
    return json.loads((RESEARCH / "media/evaluation_report.json").read_text())


@app.get("/priority-queue")
def priority_queue():
    import pandas as pd
    return pd.read_csv(RESEARCH / "media/investigation_priority.csv").to_dict(orient="records")


@app.get("/api/datasets")
def datasets():
    return {"datasets": [], "storage": "request-only"}


@app.post("/api/datasets/solve")
def solve(files: list[UploadFile] = File(...), dataset_name: str = Form("uploaded_dataset", max_length=160),
          budget_limit: int = Form(30, ge=1, le=30)):
    uploads = {}
    for upload in files:
        name = Path(upload.filename or "").name.lower()
        if name in REQUIRED or name == "reference_occupancy.csv":
            if name in uploads:
                raise HTTPException(400,"Duplicate file name " + name)
            uploads[name] = upload
    missing = REQUIRED - uploads.keys()
    if missing:
        raise HTTPException(400, "Missing CSVs: " + ", ".join(sorted(missing)))

    with TemporaryDirectory() as folder:
        root = Path(folder)
        for name, upload in uploads.items():
            (root / name).write_bytes(upload.file.read())
        # Match all supplied files byte-for-byte. A separate five-file run
        # uses transfer inference, without scoring the upload against CAL.
        labelled = 'reference_occupancy.csv' in uploads
        saved = MISSION / ('summary.json' if labelled else 'transfer.json')
        if saved.is_file() and all((root/n).read_bytes()==(ROOT/'data/01_raw'/n).read_bytes()
                                   for n in uploads):
            from src.field_plan import revise_plan
            result = json.loads(saved.read_text())
            try:
                if budget_limit!=30:
                    revise_plan(result,budget_limit)
            except ValueError as exc:
                raise HTTPException(422, str(exc)) from exc
            result["datasetName"] = dataset_name
            if labelled:
                result["evaluationBundle"]["datasetName"] = dataset_name
            result["computation"] = "cached" if budget_limit==30 else "replanned"
            return result
        from src.dataset_solver import solve_dataset_folder
        try:
            result = solve_dataset_folder(root, root / "results", dataset_name, budget_limit, compact=True)
        except (ValueError, KeyError, IndexError, TypeError, OverflowError) as exc:
            if str(exc).startswith(("Missing columns", "Empty input", "Cannot fund", "North, Central", "Expected unique", "Invalid or conflicting", "Conflicting records")):
                raise HTTPException(422, str(exc)) from exc
            raise HTTPException(422, "Check survey columns, numeric values and CAL labels.") from exc
        result["folderPath"] = None
        return result


@app.post("/api/datasets/media-analyze")
def media(file: UploadFile = File(...)):
    from backend.media_quality import analyze
    return analyze(file)
