# Beyond the Canopy — OOTY HACKS 2026 (PS2 + Mission 02: The Ghost Population)

An offline, sampling-bias-corrected biodiversity intelligence platform that combines multimodal wildlife recognition & open-set discovery (PS2) with bias-corrected occupancy modeling and constrained field-audit optimization (Mission 02).

## Verified Mission 02 Results (6 Official CSVs)
- **Dataset:** 120 sites × 10 species × 4 waves (W0–W3) = 9,728 observations (2,400 CAL labelled, 7,328 BLIND unlabelled)
- **Baseline Validation (`src/train_ghost_population.py`, CAL 5-Fold Site-Grouped CV, zero spatial leakage):**
  - AUROC: **0.9161**
  - Brier Score: **0.1138**
  - Macro-F1: **0.8424**
- **Upgraded Multi-Model Benchmark (`src/dataset_solver.py`, 97 features: normalized keys, modality-split, temporal and survey context, 5-Fold Site-Grouped CV):**
  - `LogisticRegression (C=0.1)`: **0.9663 AUROC** · **90.38% Accuracy** · **0.9037 Macro-F1** · **0.0698 Brier**
  - `LogisticRegression (Calibrated + Tuned Threshold, deployed)`: **0.9658 AUROC** · **90.62% Accuracy** · **0.9062 Macro-F1** · **0.0703 Brier** · **0.0083 ECE** · threshold 0.41
  - `Calibrated Stacked Ensemble (7 models, LogisticRegression meta-learner)`: **0.9656 AUROC** · **90.75% Accuracy** · **0.9075 Macro-F1** · **0.0700 Brier**
  - `Calibrated Ensemble (ENS5: XGBoost + LightGBM + GBDT + HistGBDT + ExtraTrees)`: **0.9634 AUROC** · **89.92% Accuracy** · **0.8990 Macro-F1** · **0.0737 Brier**
  - `LightGBM`: **0.9640 AUROC** | `XGBoost`: **0.9632 AUROC** | `HistGradientBoosting`: **0.9623 AUROC** | `GradientBoosting`: **0.9615 AUROC** | `ExtraTrees`: **0.9583 AUROC** | `RandomForest`: **0.9552 AUROC**
  - Calibration: Platt scaling fitted on out-of-fold scores (cross-fitted for honest ECE). Decision threshold tuned on OOF macro-F1. Full report: `outputs/occupancy_benchmark.json`.
- **Baseline Ecological Trends (W0 → W3, 1,200 site-species pairs):**
  - Genuine Losses: **3** (all concentrated at `SITE-074`, `CENTRAL`: `SP06`, `SP08`, `SP09`)
  - Genuine Gains: **12**
  - Stable / Uncertain: **1,185**
- **Field-Verification Audit Plan (Constraints Met):**
  - Budget Used: **30 / 30** resource units
  - Sites Selected: **26 sites** (`SOUTH`: 10, `NORTH`: 9, `CENTRAL`: 7 — ≥2 per region)
  - Top Priority: **`SITE-074`** (`CENTRAL`, cost 1, priority score 16.49)

## Supplementary Real-World Camera-Trap Validation
- 200 streamed LILA BC camera-trap images → OpenCLIP `ViT-B-32` embeddings → UMAP + HDBSCAN
- Result: **3 clusters found**, **0.819 Silhouette Score**, **0 outliers**, 1/200 low-quality frame flagged.

## Pipeline Smoke Test (Synthetic 18-sample test only)
- Used solely to verify end-to-end code execution: Audio RF Macro-F1 = 1.0, Image RF Macro-F1 = 0.8333, Open-Set AUROC = 1.0.

## Isolated New Dataset Solver (Folder-Level Isolation)
- Upload any new dataset folder (`sites.csv`, `species.csv`, `surveys.csv`, `detector_outputs.csv`, `habitat_by_wave.csv`, optional `reference_occupancy.csv`) via the UI **Dataset Solver** tab or `POST /api/datasets/solve`.
- Each uploaded dataset is stored and solved strictly inside its own isolated directory (`outputs/datasets/<slug>/inputs/` and `results/`) so every site list, trend summary, and budget plan reflects **only that dataset alone**.

## Key Output Files
- `outputs/ghost_population/ghost_population_summary.json`
- `outputs/ghost_population/audit_site_plan.csv`
- `outputs/ghost_population/ecological_trends.csv`
- `outputs/ghost_population/occupancy_predictions.csv`

## Run Offline & Web Studio
```bash
source venv/bin/activate
python3 src/train_ghost_population.py
python3 src/dataset_solver.py
python3 -m pytest -v tests/test_pipeline.py
```

```bash
# Optional FastAPI backend (for disk-persisted isolated dataset folders)
uvicorn backend.main:app --port 8000

# Frontend Studio
cd frontend && npm install && npm run dev
```
