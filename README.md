# Beyond the Canopy — OOTY HACKS 2026 (PS2 + Mission 02: The Ghost Population)

An offline, sampling-bias-corrected biodiversity intelligence platform that combines multimodal wildlife recognition & open-set discovery (PS2) with bias-corrected occupancy modeling and constrained field-audit optimization (Mission 02).

## Verified Mission 02 Results (6 Official CSVs)
- **Dataset:** 120 sites × 10 species × 4 waves (W0–W3) = 9,728 observations (2,400 CAL labelled, 7,328 BLIND unlabelled)
- **Baseline Validation (`src/train_ghost_population.py`, CAL 5-Fold Site-Grouped CV, zero spatial leakage):**
  - AUROC: **0.9161**
  - Brier Score: **0.1138**
  - Macro-F1: **0.8424**
- **Upgraded Multi-Model Benchmark (`src/dataset_solver.py`, normalized keys + temporal/survey context, 5-Fold Site-Grouped CV):**
  - `LogisticRegression (Normalized + Temporal)`: **0.9645 AUROC** · **90.17% Accuracy** · **0.9016 Macro-F1** · **0.0720 Brier**
  - `Calibrated Ensemble (ENS5: XGBoost + LightGBM + GBDT + HistGBDT + ExtraTrees)`: **0.9624 AUROC** · **89.17% Accuracy** · **0.8917 Macro-F1** · **0.0750 Brier**
  - `XGBoost`: **0.9607 AUROC** | `LightGBM`: **0.9603 AUROC** | `ExtraTrees`: **0.9603 AUROC** (`89.50%` Acc) | `GradientBoosting`: **0.9601 AUROC** | `HistGradientBoosting`: **0.9599 AUROC** | `RandomForest`: **0.9534 AUROC**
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
