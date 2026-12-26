import importlib
import json
import shutil
from datetime import datetime
from pathlib import Path
from typing import List

import pandas as pd
import torch
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from backend.core.database import init_db
from backend.schemas.observation import SystemHealth
from src.dataset_solver import (
    DATASETS_DIR,
    DEFAULT_RAW,
    MODEL_BUNDLE_PATH,
    slugify_dataset_name,
    solve_dataset_folder,
    train_and_benchmark,
)

app = FastAPI(title="Beyond the Canopy — Ooty Hacks 2026", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

REQUIRED_FILES = {
    "sites.csv",
    "species.csv",
    "surveys.csv",
    "detector_outputs.csv",
    "habitat_by_wave.csv",
}


@app.on_event("startup")
def startup():
    init_db()
    DATASETS_DIR.mkdir(parents=True, exist_ok=True)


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
            "ghost_population_ens5": MODEL_BUNDLE_PATH.exists(),
        },
        pipeline_modules=sorted(p.name for p in Path("src").glob("*.py")),
    )


@app.get("/report")
def get_evaluation_report():
    path = Path("outputs/research/media/evaluation_report.json")
    if not path.exists():
        return {"status": "not_generated"}
    return json.loads(path.read_text())


@app.get("/priority-queue")
def get_priority_queue():
    path = Path("outputs/research/media/investigation_priority.csv")
    if not path.exists():
        return {"status": "not_generated"}
    return pd.read_csv(path).to_dict(orient="records")


@app.get("/api/benchmark")
def get_benchmark():
    if MODEL_BUNDLE_PATH.exists():
        import joblib

        bundle = joblib.load(MODEL_BUNDLE_PATH)
        return {"leaderboard": bundle["leaderboard"]}
    bench = train_and_benchmark(DEFAULT_RAW, save_bundle=True)
    return {"leaderboard": bench["leaderboard"]}


@app.get("/api/datasets")
def list_isolated_datasets():
    DATASETS_DIR.mkdir(parents=True, exist_ok=True)
    items = []
    for folder in sorted(DATASETS_DIR.iterdir()):
        summary_file = folder / "results" / "summary.json"
        if folder.is_dir() and summary_file.exists():
            data = json.loads(summary_file.read_text())
            items.append(
                {
                    "slug": folder.name,
                    "datasetName": data.get("datasetName", folder.name),
                    "folderPath": data.get("folderPath"),
                    "sitesSelected": data["summary"]["audit"]["sitesSelected"],
                    "budgetUsed": data["summary"]["audit"]["budgetUsed"],
                    "genuineLosses": data["summary"]["trends"]["GENUINE_LOSS"],
                }
            )
    return {"datasets": items}


@app.get("/api/datasets/{slug}")
def get_isolated_dataset(slug: str):
    safe_slug = slugify_dataset_name(slug)
    summary_file = DATASETS_DIR / safe_slug / "results" / "summary.json"
    if not summary_file.exists():
        raise HTTPException(status_code=404, detail="Dataset folder not found.")
    return json.loads(summary_file.read_text())


@app.delete("/api/datasets/{slug}")
def delete_isolated_dataset(slug: str):
    safe_slug = slugify_dataset_name(slug)
    target = DATASETS_DIR / safe_slug
    if not target.exists():
        raise HTTPException(status_code=404, detail="Dataset folder not found.")
    shutil.rmtree(target)
    return {"deleted": safe_slug}


@app.post("/api/datasets/solve")
async def solve_uploaded_dataset(
    dataset_name: str = Form("uploaded_dataset"),
    budget_limit: int = Form(30),
    files: List[UploadFile] = File(...),
):
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    slug = f"{slugify_dataset_name(dataset_name)}_{stamp}"
    dataset_root = DATASETS_DIR / slug
    input_dir = dataset_root / "inputs"
    output_dir = dataset_root / "results"
    input_dir.mkdir(parents=True, exist_ok=True)

    saved_names: set[str] = set()
    for f in files:
        base_name = Path(f.filename or "upload.csv").name
        content = await f.read()
        (input_dir / base_name).write_bytes(content)
        saved_names.add(base_name)

    missing = sorted(REQUIRED_FILES - saved_names)
    if missing:
        shutil.rmtree(dataset_root, ignore_errors=True)
        raise HTTPException(
            status_code=400,
            detail=f"Missing required CSV files for isolated dataset solve: {', '.join(missing)}",
        )

    result = solve_dataset_folder(
        input_dir=input_dir,
        output_dir=output_dir,
        dataset_name=dataset_name,
        budget_limit=budget_limit,
    )
    result["slug"] = slug
    return result


@app.post("/api/datasets/media-analyze")
async def analyze_uploaded_media(
    file: UploadFile = File(...),
):
    """Run real acoustic SNR/F0 extraction or image blur/YOLO QA on a single uploaded recording or camera frame."""
    ext = Path(file.filename or "").suffix.lower()
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    tmp_dir = DATASETS_DIR / "_media_tmp"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    target_path = tmp_dir / f"upload_{stamp}{ext}"
    target_path.write_bytes(await file.read())

    try:
        mod2 = importlib.import_module("research.multimodal.02_modality_preprocessing")
        if ext in {".wav", ".mp3", ".flac", ".ogg", ".m4a"}:
            mod5 = importlib.import_module("research.multimodal.05_biological_consistency")
            audio_res = mod2.preprocess_audio(f"media_{stamp}", str(target_path))
            morph = mod5.extract_acoustic_morphology(str(target_path))
            return {
                "kind": "audio",
                "filename": file.filename,
                "audio_quality": audio_res.get("audio_quality"),
                "audio_snr_db": audio_res.get("audio_snr_db"),
                "f0_median_hz": morph.get("f0_median_hz"),
                "spectral_centroid_hz": morph.get("spectral_centroid_hz"),
                "duration_s": morph.get("duration_s"),
                "environmental_noise_flag": (audio_res.get("audio_snr_db") or 0.0) < 3.0,
            }
        if ext in {".jpg", ".jpeg", ".png", ".webp"}:
            img_res = mod2.preprocess_image(f"media_{stamp}", str(target_path))
            blur = float(img_res.get("image_blur_score") or 0.0)
            bboxes = []
            if mod2.YOLO_MODEL is not None:
                try:
                    import cv2

                    raw_img = cv2.imread(str(target_path))
                    if raw_img is not None:
                        ih, iw = raw_img.shape[:2]
                        yres = mod2.YOLO_MODEL(raw_img, verbose=False)
                        names = getattr(yres[0], "names", {})
                        for box in yres[0].boxes:
                            x1, y1, x2, y2 = box.xyxy[0].tolist()
                            cls_id = int(box.cls[0].item())
                            bboxes.append(
                                {
                                    "x1": round(x1 / max(iw, 1), 4),
                                    "y1": round(y1 / max(ih, 1), 4),
                                    "x2": round(x2 / max(iw, 1), 4),
                                    "y2": round(y2 / max(ih, 1), 4),
                                    "conf": round(float(box.conf[0].item()), 4),
                                    "label": str(names.get(cls_id, f"class_{cls_id}")),
                                }
                            )
                except Exception:
                    bboxes = []
            return {
                "kind": "image",
                "filename": file.filename,
                "image_quality": img_res.get("image_quality"),
                "image_blur_score": blur,
                "low_quality_flag": blur < 45.0,
                "yolo_available": mod2.YOLO_MODEL is not None,
                "bboxes": bboxes,
            }
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported media extension '{ext}'. Upload WAV/MP3 audio or JPG/PNG/WEBP image.",
        )
    finally:
        target_path.unlink(missing_ok=True)
