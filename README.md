# Beyond the Canopy — OOTY HACKS 2026 (Mission 02: The Ghost Population)

An offline, sampling-bias-corrected biodiversity intelligence platform that separates genuine local species losses from misleading detection drops caused by broken or noisy sensors.

## Verified Mission 02 Results (6 Official CSVs)
- **Dataset:** 120 sites × 10 species × 4 waves (W0–W3) = 9,728 observations (2,400 CAL labelled, 7,328 BLIND unlabelled)
- **Validation (CAL 5-Fold Site-Grouped CV, zero spatial leakage):**
  - AUROC: **0.9161**
  - Brier Score: **0.1138**
  - Macro-F1: **0.8424**
- **Ecological Trends (W0 → W3, 1,200 site-species pairs):**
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

## Key Output Files
- `outputs/ghost_population/ghost_population_summary.json`
- `outputs/ghost_population/audit_site_plan.csv`
- `outputs/ghost_population/ecological_trends.csv`
- `outputs/ghost_population/occupancy_predictions.csv`

## Run Offline
```bash
source venv/bin/activate
python3 src/train_ghost_population.py
python3 -m pytest -v tests/test_pipeline.py
```

## Run Interactive Web App (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
