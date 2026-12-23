import { Arrow } from "./Mark";

const MODEL_STACK = [
  {
    stage: "01 · Vision & Quality Gate",
    title: "OpenCLIP ViT-B-32 + YOLOv11n + Blur QA",
    detail:
      "Crops wildlife frames, flags blurry or dark traps via Laplacian variance, and projects animal sightings into 512-D OpenCLIP visual space.",
    specs: ["YOLOv11n / YOLO26n", "OpenCLIP ViT-B-32", "Blur & Brightness QA"],
  },
  {
    stage: "02 · Bioacoustic Pipeline",
    title: "Bandpass (100–7,500 Hz) + ResNet34 Mel",
    detail:
      "Drops low-frequency wind rumble, builds 64-band Log-Mel spectrograms at 16 kHz, gates noisy clips (SNR < 3 dB), and checks call physics via F0 allometry.",
    specs: ["16 kHz · 64 Mels", "ResNet34 CNN", "Allometry F0 Check"],
  },
  {
    stage: "03 · Open-Set Unknown Discovery",
    title: "Mahalanobis Distance + UMAP + HDBSCAN",
    detail:
      "Instead of forcing unfamiliar wildlife into wrong labels, computes centroid distance ratios to isolate unknown biological patterns for researcher triage.",
    specs: ["Known vs Unknown Gate", "UMAP 2D Projection", "HDBSCAN Clustering"],
  },
  {
    stage: "04 · Bias-Corrected Occupancy Models",
    title: "7 Models + Calibrated Stack + ENS5",
    detail:
      "Trains LogisticRegression, XGBoost, LightGBM, ExtraTrees, GradientBoosting, HistGradientBoosting and RandomForest on 97 features, grouped strictly by site_id with zero spatial leakage. Platt scaling calibrates the scores, and the decision threshold is tuned on out-of-fold macro-F1.",
    specs: ["LogisticRegression", "XGBoost · LightGBM", "ExtraTrees · RandomForest", "GradientBoosting · HistGB", "Platt Calibration", "Tuned Threshold"],
  },
];

const MODEL_RESULTS = [
  { name: "LogisticRegression (Normalized + Temporal)", auroc: "0.9663", note: "Best single model · 90.38% accuracy · Brier 0.0698" },
  { name: "LogisticRegression (Calibrated · Deployed)", auroc: "0.9658", note: "Tuned threshold 0.41 · 90.62% accuracy · ECE 0.0083" },
  { name: "Calibrated Stacked Ensemble (7 Models)", auroc: "0.9656", note: "90.75% accuracy · LogisticRegression meta-learner" },
  { name: "LightGBM", auroc: "0.9640", note: "5-fold site-grouped CV" },
  { name: "Calibrated Ensemble (ENS5)", auroc: "0.9634", note: "XGBoost + LightGBM + GBDT + HistGB + ExtraTrees" },
  { name: "XGBoost", auroc: "0.9632", note: "5-fold site-grouped CV" },
  { name: "HistGradientBoosting", auroc: "0.9623", note: "5-fold site-grouped CV" },
  { name: "GradientBoosting", auroc: "0.9615", note: "5-fold site-grouped CV" },
  { name: "ExtraTrees", auroc: "0.9583", note: "5-fold site-grouped CV" },
  { name: "RandomForest", auroc: "0.9552", note: "5-fold site-grouped CV" },
];

export function ModelsSection() {
  return (
    <section id="models" className="border-t border-ink/12 bg-paper py-20 md:py-28">
      <div className="shell">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-[44rem]">
            <p className="type-note font-semibold tracking-wide text-tape-deep uppercase">
              Project Summary · Models Used
            </p>
            <h2 className="type-title mt-2">The models behind Beyond the Canopy</h2>
            <p className="type-lead mt-4 text-soft">
              Beyond the Canopy is an offline biodiversity platform. It finds wildlife in camera frames and audio, keeps
              open-set unknowns separate, and corrects occupancy estimates for where survey teams could not walk. Every
              model below runs on-device, with no data sent to a server.
            </p>
          </div>
          <a href="/app" className="btn btn-tape shrink-0">
            Open Dashboard
            <Arrow />
          </a>
        </div>

        {/* 4 Core Pipeline Model Cards */}
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {MODEL_STACK.map((m) => (
            <article
              key={m.stage}
              className="flex flex-col justify-between rounded-[0.45rem] border border-ink/14 bg-mist/60 p-6"
            >
              <div>
                <div className="font-mono text-xs font-semibold text-shola uppercase">{m.stage}</div>
                <h3 className="type-heading mt-2 text-ink">{m.title}</h3>
                <p className="mt-2.5 text-[0.98rem] text-soft">{m.detail}</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {m.specs.map((spec) => (
                  <span
                    key={spec}
                    className="rounded-[0.3rem] border border-ink/15 bg-paper px-2.5 py-1 font-mono text-xs font-medium text-ink"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>

        {/* Occupancy model results */}
        <div className="mt-14 rounded-[0.55rem] bg-shola p-7 text-mist md:p-10">
          <div className="flex flex-col justify-between gap-4 border-b border-mist/15 pb-6 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-xs font-semibold tracking-wider text-tape uppercase">
                Occupancy Model Results
              </p>
              <h3 className="type-heading mt-2 text-[clamp(1.5rem,2.3vw,2.1rem)] text-paper">
                Site-grouped validation on the Mission 02 dataset
              </h3>
            </div>
            <span className="font-mono text-xs text-haze">AUROC · 5-fold GroupKFold · zero spatial leakage</span>
          </div>

          <ul className="mt-7 grid gap-x-10 gap-y-0 md:grid-cols-2">
            {MODEL_RESULTS.map((r) => (
              <li
                key={r.name}
                className="flex items-baseline justify-between gap-4 border-b border-mist/12 py-3.5 last:border-b-0"
              >
                <span className="min-w-0">
                  <span className="block font-semibold text-paper">{r.name}</span>
                  <span className="block text-sm text-haze">{r.note}</span>
                </span>
                <span className="tabular font-mono text-lg font-semibold text-tape">{r.auroc}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
