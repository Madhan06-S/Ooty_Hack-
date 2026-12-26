# Mission 02 · Methods and reproducibility

[Project overview](../README.md) · [Interactive model results](https://beyond-the-canopy-flame.vercel.app/app#models)

## Data sources

| Source | How the project uses it |
| --- | --- |
| [Organizer survey](../data/01_raw) | Six synthetic files with sites, species, habitat by wave, visits, detector output and CAL reference occupancy. These are the inputs for the mission model. |
| [iNaturalist Research-grade Observations via GBIF](https://doi.org/10.15468/ab3s5x) | The [snapshot and query URLs](../frontend/src/observations.json) cover 69 CC0 human sightings of five species in Tamil Nadu, 2017–2025. The dashboard omits coordinates. These presence-only observations lack repeated absence surveys, so the model excludes them from training and scoring. |
| [Media fixtures](../data/01_raw/metadata/observations.csv) | Synthetic audio and images for preprocessing and upload checks. The [earlier camera-trap experiment](../research/README.md) used a separate public dataset. |

The terrain and marker illustrate the project. The organizer survey does not supply site coordinates.

## From visits to field checks

1. [Clean survey records](../src/survey_inputs.py). Normalize identifiers, remove 104 duplicate survey rows and 1,037 duplicate detector rows, merge repeated habitat measurements and check sensor values. A sensor with no active minutes cannot establish absence.
2. [Estimate visit evidence](../src/visit_evidence.py). Two pairs of models compare log odds with and without detector readings. One uses histogram gradient boosting, the other logistic regression with a smooth sensor response. They account for survey effort, weather, device firmware and species suitability.
3. [Reconstruct occupancy](../src/dataset_solver.py). Combine evidence across active visits. A two-state Markov model passes information from earlier and later waves. Persistence of 0.85 and evidence multipliers of 0.5 and 1.0 are modelling choices. Logistic regression combines this evidence with habitat and effort variables. These are retrospective estimates across the full survey.
4. [Flag changes](../outputs/mission/ecological_trends.csv). A move from at least 65% estimated presence to 35% or less flags potential loss. The reverse flags potential gain. A first-wave detection followed by a final-wave miss with at least 60% estimated presence flags a possible ghost population and takes precedence over a gain. The CSV labels GENUINE_LOSS and GENUINE_GAIN indicate hypotheses for review. Uncertainty is normalized Bernoulli variance, 4p(1−p).
5. [Choose sites](../src/field_plan.py). Each species contributes its conservation weight multiplied by final uncertainty plus a bonus inside the weighting of 1 for a potential loss or 0.8 for a ghost signal. Exact dynamic programming maximizes total priority at the chosen budget and requires two or more sites per region. SITE-113 ranks first at 30 units. The [browser planner](../frontend/src/lib/fieldPlan.ts) recalculates visits without retraining.

## Validation

Each fold holds out entire sites. The pooled run chooses a threshold of 0.45 from cross-fitted CAL predictions. The nested check fits the estimator and calibration and chooses the threshold within each outer training split. Each outer fold evaluates 12 held-out sites.

| Version | Accuracy | Macro-F1 | Precision | Recall | AUROC | Brier ↓ | ECE ↓ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| v5 pooled | 91.92% | 0.9192 | 0.9180 | 0.9195 | 0.9729 | 0.0620 | 0.0070 |
| v6 pooled | 92.25% | 0.9225 | 0.9171 | 0.9279 | 0.9742 | 0.0601 | 0.0112 |
| v5 nested | 91.83% | 0.9183 | 0.9165 | 0.9195 | 0.9732 | 0.0617 | 0.0087 |
| v6 nested | 91.88% | 0.9187 | 0.9250 | 0.9103 | 0.9743 | 0.0600 | 0.0130 |

The accuracy gains represent eight additional correct rows in pooled evaluation and one in nested validation. Both versions use the same development set, so these differences may reflect sampling variation. Expected calibration error (ECE, ten equal-width bins) increased, pooled precision dipped and nested recall fell. BLIND accuracy and performance on new landscapes remain unknown.

## Reproduce the mission

Install the [project dependencies](../README.md#run-locally) first. From the repository root, run the commands in order.

```sh
python -m src.validate_hosted
python -m src.build_sample
python -m pytest tests -q
npm run build --prefix frontend
```

| File in [outputs/mission](../outputs/mission) | Purpose |
| --- | --- |
| [occupancy_predictions.csv](../outputs/mission/occupancy_predictions.csv) | 4,800 probabilities, detection flags, effort and uncertainty values |
| [ecological_trends.csv](../outputs/mission/ecological_trends.csv) | One change classification per site and species |
| [audit_site_plan.csv](../outputs/mission/audit_site_plan.csv) | All 120 sites ranked with costs and selection flags |
| [benchmark.json](../outputs/mission/benchmark.json) and [nested_validation.json](../outputs/mission/nested_validation.json) | Pooled and nested CAL scores |
| [summary.json](../outputs/mission/summary.json) | Complete six-file mission dashboard |
| [transfer.json](../outputs/mission/transfer.json) | Five-file run without reference labels, using a model fitted on the official CAL data |

The [frontend preparation script](../frontend/scripts/prepare.mjs) builds both ZIP downloads, the observations CSV and the browser snapshots on each build or development start. The public results archive contains the standard 30-unit plan. Use **Export selected sites** or **Export report** in the app to save a different budget.

## Uploads and storage

The server reuses a saved run only when the supplied CSV files match the corresponding inputs byte for byte. A new budget recomputes the field plan. Changed inputs trigger fresh analysis. Vercel processes files in a temporary directory for that request. Settings and field reviews stay in the browser.

The browser handles files above the 4.4 MB upload threshold and can fall back to local analysis if the server is unavailable. Hosted image and audio analysis measures recording quality. Species identification still requires review. For sensitive data use the offline server.
