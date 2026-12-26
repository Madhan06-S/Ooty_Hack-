# Beyond the Canopy · Ooty Hacks 2026 · OTY244

[Open the dashboard](https://beyond-the-canopy-flame.vercel.app/app) · [Mission inputs](https://beyond-the-canopy-flame.vercel.app/sample-survey.zip) · [Mission results](https://beyond-the-canopy-flame.vercel.app/mission-results.zip)

## PS2 and Mission 02 · The Ghost Population

Start with the four-step **Guided tour** on the dashboard. Compare a missed detection with a possible loss, inspect the nested model scores and change the field budget. Use **Open this field plan** to keep your budget or Escape to cancel.

Open **Evidence** to examine presence, detection, uncertainty and effective effort by site, species and wave. Select a pair and follow its rank into the field plan. **Species & model** compares predicted occupancy with raw detections. **Data quality** reports survey coverage, key corrections and measurement exclusions. **Upload** accepts CSVs, supported evaluation reports and media for quality checks.

The six organizer-provided survey files contain synthetic detector outputs. The separate **Real observations** view contains 69 CC0 human observations of five species in Tamil Nadu from 2017 to 2025. Source links and query URLs are in [observations.json](frontend/src/observations.json) and [observations.csv](frontend/public/observations.csv), from [iNaturalist Research-grade Observations via GBIF](https://doi.org/10.15468/ab3s5x). Coordinates are omitted. These records lack the effort and repeated absence surveys needed to estimate occupancy. They are excluded from model fitting and evaluation. The year and species filters show counts from this CC0 sample only. The Three.js terrain and survey beacon are illustrative. The mission does not supply site coordinates.

## Reproducible mission results

| Validation by site | Accuracy | Macro-F1 | Precision | Recall | AUROC | Brier ↓ | ECE ↓ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| v4 pooled reference | 91.58% | 0.9158 | 0.9133 | 0.9179 | 0.9727 | 0.0627 | 0.0087 |
| v5 pooled, threshold 0.465 | 91.92% | 0.9192 | 0.9180 | 0.9195 | 0.9729 | 0.0620 | 0.0070 |
| v5 nested | 91.83% | 0.9183 | 0.9165 | 0.9195 | 0.9732 | 0.0617 | 0.0087 |
| v6 pooled, threshold 0.45 | 92.25% | 0.9225 | 0.9171 | 0.9279 | 0.9742 | 0.0601 | 0.0112 |
| v6 nested | 91.88% | 0.9187 | 0.9250 | 0.9103 | 0.9743 | 0.0600 | 0.0130 |

Compared with v5, accuracy, macro-F1, AUROC and Brier score improved in both evaluations. Calibration error increased in both. Pooled precision and nested recall decreased. The accuracy gain amounts to eight rows in pooled evaluation and one row in nested validation. These small changes may reflect sampling variation.

All scores use 2,400 labelled CAL rows from 60 sites. The remaining 2,400 BLIND rows have no evaluation labels. The pooled run selects the macro-F1 threshold using cross-fitted predictions. Nested validation refits the estimator, Platt calibration and decision threshold inside each outer training split. Both analyses use the same development dataset, including for model design. Generalization to new landscapes and BLIND accuracy remain unknown. ECE uses ten equal-width probability bins.

The pipeline normalizes survey keys, removes 104 duplicate survey and 1,037 duplicate detector rows, merges duplicate habitat observations and handles invalid measurements. Two pairs of models estimate the log odds with and without detector scores. One pair uses histogram gradient boosting and one uses logistic regression with a smooth sensor response, firmware adjustment and interactions with survey conditions. The model sums the difference for each pair over active visits. A two-state Markov filter summarizes evidence before and after each wave, using persistence 0.85 and evidence multipliers of 0.5 and 1.0 chosen on development data. Logistic regression combines these features with habitat, species and effort covariates. The estimates reconstruct past waves using the full sequence. CAL outputs use cross-fitted probabilities. BLIND outputs use the model fitted on the CAL set.

[Mission output files](outputs/mission) cover 120 sites, 10 species and four waves. Of 1,200 pairs, 166 fall from ≥65% to ≤35% presence probability and 95 show the reverse. A ghost flag takes precedence over a gain when a first-wave detection disappears and estimated final presence stays at least 60%. There are 39 ghost flags and 900 other pairs. The CSV labels GENUINE_LOSS and GENUINE_GAIN are model flags requiring verification. Uncertainty is normalized Bernoulli variance 4p(1−p), a measure of classification ambiguity. It does not represent an interval for model error.

The planner maximizes total priority using exact dynamic programming. Each species contributes its conservation weight times the sum of final uncertainty and a bonus of 1 for a possible loss or 0.8 for a ghost signal. The plan selects 24 sites with 30 of 30 units. North receives 10 visits, Central 7 and South 7. SITE-113 ranks first with priority 21.65 at cost 3. Moving the slider to 15 units selects 14 sites. The field CSV and JSON report follow the active plan. The public results ZIP always contains the 30-unit plan. The optimizer requires at least two sites in each region and rejects infeasible budgets.

## Offline use

On the hosted dashboard, choose **Save offline** while connected. Once saved, the current public dashboard, mission inputs and results work without network access. Browser-only analysis computes a smaller logistic baseline with CAL labels, or an uncalibrated heuristic when labels are absent. Uploaded files are never included in the offline cache. Settings and field reviews are stored locally.

The release ZIP includes the built dashboard. With Python 3, run `python start.py` from the extracted folder and open http://127.0.0.1:8100. To reproduce the full analysis offline, install the dependencies once on a Python 3.12 workstation. Build the frontend once if using a source checkout without frontend/dist.

```sh
python -m pip install -r requirements.txt uvicorn httpx pytest
npm ci --prefix frontend
npm run build --prefix frontend
```

These commands run locally and need no external API or model download after installation.

```sh
python -m src.validate_hosted
python -m src.build_sample
python -m pytest tests -q
python start.py 8100 --full
```

The full server compares each input byte-for-byte with the official files. It can reuse a matching six-file labelled run or a separate five-file unlabelled run. A budget change recomputes site selection only. Changes to the files trigger the full solver. The full model can process the five survey CSVs without reference_occupancy.csv using transfer from the supplied CAL data. A fresh model run for the six official inputs can always be forced with `python -m src.build_sample`. Rebuild the frontend to embed changed outputs.

## Earlier PS2 experiments

The following section records earlier experiments and their original output locations. Use the v6 links above for the current submission.

## Offline research pipeline

### Historical model accuracy & Mission 02 Results (6 Official CSVs)
- **Dataset:** 120 sites × 10 species × 4 waves (`W0–W3`) = 4,800 site–species–wave records (`2,400` CAL labelled, `2,400` unlabelled)
- **Baseline Model (`src/train_ghost_population.py`, CAL 5-Fold Site-Grouped CV, zero spatial leakage):**
  - AUROC: **0.9161** · Brier Score: **0.1138** · Macro-F1: **0.8424**
- **Upgraded 97-Feature Multi-Model Benchmark (`src/dataset_solver.py`, 5-Fold Site-Grouped CV):**
  - `LogisticRegression (C=0.1)`: **0.9663 AUROC** · **90.38% Accuracy** · **0.9037 Macro-F1** · **0.0698 Brier**
  - `LogisticRegression (Calibrated + Tuned Threshold, previous model)`: **0.9658 AUROC** · **90.62% Accuracy** · **0.9062 Macro-F1** · **0.0703 Brier** · **0.0083 ECE** (threshold `0.41`)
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
├── biodiversity-monitoring-landing-page/  # Archived landing page sources
├── configs/                          # Audio, vision & fusion YAML configs
├── data/                             # Official CSV survey files & sample media
├── frontend/                         # React landing page (/) and survey dashboard (/app)
├── outputs/
│   ├── ghost_population/             # Verified baseline predictions, trends & audit CSVs
│   ├── occupancy_benchmark.json      # 10-model 5-fold GroupKFold leaderboard & ECE
│   └── hf_real_clusters_summary.json # 200-image LILA BC camera-trap validation metrics
├── src/                              # Core ML pipelines, stacked ensemble & solver
├── tests/                            # Automated pytest verification suite
├── requirements-offline.txt          # Full offline pipeline dependencies
└── README.md                         # Project documentation & evaluation matrix
```

---

## Run & Verify Offline
```bash
pip install -r requirements-offline.txt

# 1. Reproduce Mission 02 baseline + multi-model 97-feature benchmark
python3 src/train_ghost_population.py
python3 src/dataset_solver.py

# 2. Run automated evaluation-matrix test suite
python3 -m pytest -v tests/test_pipeline.py

# 3. Build frontend dashboard (/ & /app)
cd frontend && npm install && npm run build && npm run dev -- --port 5173
```

## Vercel deployment

The hosted build serves the landing page at `/`, the React dashboard at
`/app` and the stateless FastAPI function at `/api/*`. Check `/health` after deployment.
Deploy from the repository root with `vercel deploy --prod` after linking
the intended Vercel project. Keep the project root at the repository root.
The build uses Python 3.12 and the slim root requirements.txt.
For local verification in a clean Python 3.12 environment, run:

```sh
python -m pip install -r requirements.txt httpx pytest
python -m pytest tests
# For live uploads, run python -m uvicorn api.index:app --port 8000 in a second terminal.
npm ci --prefix frontend
npm run build --prefix frontend
```

Upload the six CSVs in data/01_raw together to reproduce the calibrated
visit evidence and logistic regression run. Five CSVs without reference_occupancy.csv use a
model fitted on the official reference data. The hosted API returns the
hosted and historical results at /api/benchmark and fits the v6 model
for uploads. Uploaded data is processed in request-scoped temporary storage.
The app does not maintain a server-side upload history. Reloading clears
the uploaded data. The dashboard opens with the sample survey. Browser settings and reviews use local storage.

The dashboard uses browser analysis for CSV bundles or individual media
larger than 4.4 MB, and as a fallback if the API is unavailable. Supported
smaller uploads are sent to Vercel. The hosted media endpoint measures audio
quality and image sharpness/exposure. Object detection requires the offline
installation and model weights. Use the offline edition for sensitive data.
