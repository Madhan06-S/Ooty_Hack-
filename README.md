# Beyond the Canopy — OOTY HACKS 2026 (PS2 + Mission 02: The Ghost Population)

An offline, sampling-bias-corrected biodiversity intelligence platform that pairs multimodal wildlife recognition & open-set discovery (PS2) with leakage-free bias-corrected occupancy modeling and constrained field-audit optimization (Mission 02).

## Verified Model Accuracy & Mission 02 Results (6 Official CSVs)
- **Dataset:** 120 sites × 10 species × 4 waves (`W0–W3`) = 9,728 observations (`2,400` CAL labelled, `7,328` BLIND unlabelled)
- **Baseline Model (`src/train_ghost_population.py`, CAL 5-Fold Site-Grouped CV, zero spatial leakage):**
  - AUROC: **0.9161** · Brier Score: **0.1138** · Macro-F1: **0.8424**
- **Upgraded 97-Feature Multi-Model Benchmark (`src/dataset_solver.py`, 5-Fold Site-Grouped CV):**
  - `LogisticRegression (C=0.1)`: **0.9663 AUROC** · **90.38% Accuracy** · **0.9037 Macro-F1** · **0.0698 Brier**
  - `LogisticRegression (Calibrated + Tuned Threshold, deployed)`: **0.9658 AUROC** · **90.62% Accuracy** · **0.9062 Macro-F1** · **0.0703 Brier** · **0.0083 ECE** (threshold `0.41`)
  - `Calibrated Stacked Ensemble (7 models, LogisticRegression meta-learner)`: **0.9656 AUROC** · **90.75% Accuracy** · **0.9075 Macro-F1** · **0.0700 Brier**
  - `Calibrated Ensemble (ENS5: XGBoost + LightGBM + GBDT + HistGBDT + ExtraTrees)`: **0.9634 AUROC** · **89.92% Accuracy** · **0.8990 Macro-F1** · **0.0737 Brier**
  - Individual Gradient/Tree Benchmarks: `LightGBM` (**0.9640 AUROC**) · `XGBoost` (**0.9632 AUROC**) · `HistGradientBoosting` (**0.9623 AUROC**) · `GradientBoosting` (**0.9615 AUROC**) · `ExtraTrees` (**0.9583 AUROC**) · `RandomForest` (**0.9552 AUROC**)
  - Full machine-readable leaderboard & ECE metrics: `outputs/occupancy_benchmark.json`
- **Baseline Ecological Trends (`W0 → W3`, 1,200 site × species pairs):**
  - Genuine Losses: **3** (all concentrated at `SITE-074`, `CENTRAL`: `SP06`, `SP08`, `SP09`)
  - Genuine Gains: **12** · Stable / Uncertain: **1,185**
- **Constrained Field-Verification Audit Plan (`outputs/ghost_population/audit_site_plan.csv`):**
  - Budget Used: **30 / 30** resource units · Sites Selected: **26 sites** (`SOUTH`: 10, `NORTH`: 9, `CENTRAL`: 7 — satisfies ≥ 2 per region)
  - Top Priority: **`SITE-074`** (`CENTRAL`, cost `1`, priority score `16.49`)

## Supplementary Real-World Camera-Trap Validation
- 200 streamed LILA BC camera-trap images → OpenCLIP `ViT-B-32` embeddings → UMAP + HDBSCAN (`src/run_hf_images.py`, `src/cluster_hf_real.py`)
- Result: **3 clusters found**, **0.819 Silhouette Score**, **0 outliers**, `1/200` low-quality frame flagged (`outputs/hf_real_clusters_summary.json`).

## Pipeline Smoke Test (18-Sample Execution Check Only)
- Verifies end-to-end multimodal stages cleanly (`src/run_all.py`): Audio RF Macro-F1 = `1.0`, Image RF Macro-F1 = `0.8333`, Open-Set AUROC = `1.0` (`outputs/all_metrics_report.json`).

---

## AI Evaluation Matrix Mapping
| Evaluation Criterion | Implementation & Evidence | Verified Output / Artifact |
|---|---|---|
| **Leakage-Free Spatial CV** | 5-fold `GroupKFold(site_id)` trained strictly on CAL sites | `src/train_ghost_population.py`, `src/dataset_solver.py` |
| **Calibration & Threshold Tuning** | Out-of-fold Platt scaling + OOF Macro-F1 threshold (`ECE 0.0083`) | `outputs/occupancy_benchmark.json` |
| **Data Hygiene & Effort Bias** | Key normalization (`30` wave fixes, `12` dup merges), `active_minutes <= 0` masking | `src/dataset_solver.py` (`build_feature_table`) |
| **Open-Set & Multimodal Vision** | OpenCLIP + Mahalanobis OOD gate + UMAP/HDBSCAN clustering | `outputs/hf_real_clusters_summary.json`, `src/03_embeddings_and_openset.py` |
| **Constrained Field Audit Plan** | Budget ≤ 30 units & ≥ 2 sites/region (`26` sites, `30/30` units) | `outputs/ghost_population/audit_site_plan.csv` |
| **Isolated Upload & Web Dashboard** | Stitch light-theme single-page UI + optional FastAPI `/api/datasets/solve` | `frontend/`, `backend/main.py` |
| **Automated Verification** | 7-test schema, constraint, benchmark & cluster verification suite | `tests/test_pipeline.py` |

---

## Structured Repository Layout
```text
├── backend/                          # FastAPI backend & SQLite/Pydantic schemas
│   ├── core/                         # database initialization
│   ├── schemas/                      # UnifiedObservation Pydantic models
│   └── main.py                       # Dataset solver & media inference API
├── biodiversity-monitoring-landing-page/  # Editorial Nilgiris landing page (/)
├── configs/                          # Audio, vision & fusion YAML configs
├── data/                             # Official CSV survey files & sample media
├── frontend/                         # Upload-driven Stitch light-theme dashboard (/app)
├── outputs/
│   ├── ghost_population/             # Verified baseline predictions, trends & audit CSVs
│   ├── occupancy_benchmark.json      # 10-model 5-fold GroupKFold leaderboard & ECE
│   └── hf_real_clusters_summary.json # 200-image LILA BC camera-trap validation metrics
├── src/                              # Core ML pipelines, stacked ensemble & solver
├── tests/                            # Automated pytest verification suite
├── requirements.txt                  # Pinned Python dependencies
└── README.md                         # Project documentation & evaluation matrix
```

---

## Run & Verify Offline
```bash
pip install -r requirements.txt

# 1. Reproduce Mission 02 baseline + multi-model 97-feature benchmark
python3 src/train_ghost_population.py
python3 src/dataset_solver.py

# 2. Run automated evaluation-matrix test suite
python3 -m pytest -v tests/test_pipeline.py

# 3. Build frontend dashboard (/ & /app)
cd frontend && npm install && npm run build && npm run dev -- --port 5173
```
