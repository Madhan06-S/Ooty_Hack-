# Beyond the Canopy

**Ooty Hacks 2026 · Team OTY244 · PS2 · Mission 02 — The Ghost Population**

[Open the dashboard](https://beyond-the-canopy-flame.vercel.app/app) · [Download survey inputs](https://beyond-the-canopy-flame.vercel.app/sample-survey.zip) · [Download results](https://beyond-the-canopy-flame.vercel.app/mission-results.zip) · [Read the methods](docs/methods.md)

When a sensor misses a species, has the species disappeared? Beyond the Canopy uses repeated surveys, sensor uptime and environmental conditions to estimate where wildlife may still be present. It then recommends which sites a field team should check first.

[![Dashboard showing survey coverage, validation accuracy, possible losses and the first recommended field visit](docs/dashboard.jpg)](https://beyond-the-canopy-flame.vercel.app/app)

## Try the demo

1. Open **Guided tour**. Compare species SP06 at SITE-011 and SITE-030. Both detectors missed it in the last wave. The model estimates a 98.1% chance of presence at the first site and 19.0% at the second.
2. Open [Evidence](https://beyond-the-canopy-flame.vercel.app/app#evidence) to inspect each wave’s detection, effort and uncertainty. Filter by site, species, region or trend.
3. Open [Field plan](https://beyond-the-canopy-flame.vercel.app/app#audit-plan) and move the budget from 30 to 15 units. The plan changes from 24 to 14 visits while keeping at least two visits in each region. Export the selected sites as CSV.

## Mission results

The organizers provided six synthetic survey files covering **120 sites × 10 species × 4 waves**. Only the 60 calibration sites have labels. The model estimates presence for all 4,800 records.

| Question | Result | Evidence |
| --- | --- | --- |
| How well did the model perform on held-out sites? | 91.88% nested accuracy, 92.25% pooled accuracy | [Validation folds](outputs/mission/nested_validation.json) · [Pooled metrics](outputs/mission/benchmark.json) |
| Which changes warrant review? | 166 potential losses, 95 potential gains and 39 possible missed presences | [1,200 site–species pairs](outputs/mission/ecological_trends.csv) |
| Where should teams go? | 10 North, 7 Central and 7 South at 30 of 30 units | [Ranked site plan](outputs/mission/audit_site_plan.csv) |

These flags need field verification. Accuracy on the 2,400 unlabelled BLIND records is unknown. [Real observations](https://beyond-the-canopy-flame.vercel.app/app#records) shows a separate collection of 69 CC0 wildlife sightings from Tamil Nadu. See the [data sources](docs/methods.md#data-sources) for provenance and limitations.

## Run locally

Use Python 3.12 and Node.js 22 or 24 with npm. From the repository root, in a virtual environment, run the following commands.

```sh
python -m pip install -r requirements.txt uvicorn httpx pytest
npm ci --prefix frontend
npm run build --prefix frontend
python start.py 8100 --full
```

Open [the local dashboard](http://127.0.0.1:8100/app). The build reads the checked-in mission results. No model download or training is needed to start.

- **Offline demo** — Select **Save offline** in the hosted app while connected. The saved dashboard includes the mission results. New browser-only uploads use a smaller baseline. Run the full Python server above for offline model fitting.
- **Development** — Start `python -m uvicorn api.index:app --port 8000` and `npm run dev --prefix frontend` in separate terminals.
- **Verification** — Run `python -m pytest tests -q`. See [reproducing the analysis](docs/methods.md#reproduce-the-mission) for training and validation.
- **Deployment** — Vercel builds from the repository root using [vercel.json](vercel.json). The production routes are [home](https://beyond-the-canopy-flame.vercel.app/), [dashboard](https://beyond-the-canopy-flame.vercel.app/app), [health](https://beyond-the-canopy-flame.vercel.app/api/health) and [benchmark](https://beyond-the-canopy-flame.vercel.app/api/benchmark).

## Find your way around

| Directory | Contents |
| --- | --- |
| [frontend/](frontend) | React, TypeScript, Three.js, the dashboard and offline build scripts |
| [api/](api) | Stateless FastAPI routes for Vercel and the full local server |
| [backend/](backend) | Media quality checks, observation schema and optional local storage server |
| [src/](src) | Survey cleaning, visit evidence, occupancy model, validation and field planning |
| [data/01_raw/](data/01_raw) | Six survey CSVs and separate media test fixtures |
| [outputs/mission/](outputs/mission) | Published results and saved inference runs |
| [tests/](tests) | Model, budget, upload and API checks |
| [research/](research) | Earlier PS2 experiments, setup scripts and [historical results](outputs/research) |
