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
    stage: "04 · Bias-Corrected Occupancy Suite",
    title: "ENS5 Calibrated Ensemble + 5-Fold GroupKFold",
    detail:
      "Trains XGBoost, LightGBM, ExtraTrees, GradientBoosting, HistGB, RandomForest, and LogisticRegression grouped strictly by site_id with zero spatial leakage.",
    specs: ["7 Models + ENS5", "5-Fold GroupKFold", "Brier Calibrated"],
  },
];

const MONITORING_CHALLENGES = [
  {
    num: "01",
    challenge: "Silent & Broken Sensors",
    problem: "Devices that log zero active minutes look identical to local extinction in raw counts.",
    solution: "Masks active_minutes <= 0 before modeling occupancy so equipment downtime never skews trends.",
  },
  {
    num: "02",
    challenge: "Rain, Wind Noise & Canopy Occlusion",
    problem: "Monsoon rain, road noise, and dense leaves mask real wildlife calls and camera frames.",
    solution: "Computes effort and environmental quality weights across noise, rain, and obstruction indices.",
  },
  {
    num: "03",
    challenge: "Modality Mismatch Across Species",
    problem: "Canopy birds are heard well on audio but missed on ground cameras; nocturnal mammals reverse that.",
    solution: "Weights each detection by species-specific audio_suitability and camera_suitability.",
  },
  {
    num: "04",
    challenge: "Road-Biased & Unlabelled Transects",
    problem: "Surveys cluster near roads while remote mountain blocks lack ground-truth CAL labels.",
    solution: "Uses site-grouped cross-validation (no spatial leakage) + constrained ranger budget auditing.",
  },
  {
    num: "05",
    challenge: "Unfamiliar / Open-Set Species",
    problem: "Closed classifiers assign confident wrong labels to rare vocalizations or novel species.",
    solution: "Mahalanobis open-set gate + UMAP/HDBSCAN clusters unknowns separately for expert review.",
  },
  {
    num: "06",
    challenge: "Inconsistent CSV Keys & Duplicates",
    problem: "Trailing spaces (' W0 '), lowercase wave tags ('w3'), and duplicate rows fracture joins.",
    solution: "Automated schema hygiene normalizes keys and deduplicates habitat waves at upload time.",
  },
];

export function ModelsSection() {
  return (
    <section id="models" className="border-t border-ink/12 bg-paper py-20 md:py-28">
      <div className="shell">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-[44rem]">
            <p className="type-note font-semibold tracking-wide text-tape-deep uppercase">
              Offline Multimodal AI &amp; Ecological Modeling
            </p>
            <h2 className="type-title mt-2">
              Models built for real forest conditions, not lab assumptions
            </h2>
            <p className="type-lead mt-4 text-soft">
              Every uploaded dataset runs through schema hygiene, site-grouped validation, species-modality weighting,
              and open-set uncertainty checks—without sending data off-device.
            </p>
          </div>
          <a href="/app" className="btn btn-tape shrink-0">
            Open Platform (/app)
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

        {/* 6 Real-World Field & Data Challenges */}
        <div className="mt-16 rounded-[0.55rem] bg-shola p-7 text-mist md:p-10">
          <div className="flex flex-col justify-between gap-4 border-b border-mist/15 pb-6 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-xs font-semibold tracking-wider text-tape uppercase">
                Field &amp; Data Challenges Handled
              </p>
              <h3 className="type-heading mt-2 text-[clamp(1.5rem,2.3vw,2.1rem)] text-paper">
                Why standard AI fails in forest monitoring—and how we handle each challenge
              </h3>
            </div>
            <span className="font-mono text-xs text-haze">
              Diagnosed automatically per uploaded dataset
            </span>
          </div>

          <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {MONITORING_CHALLENGES.map((c) => (
              <div
                key={c.num}
                className="flex flex-col justify-between rounded-[0.4rem] border border-mist/15 bg-understory/80 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-tape">{c.num}</span>
                    <span className="text-[11px] font-medium text-haze">Active Diagnostic</span>
                  </div>
                  <h4 className="mt-2 text-lg font-semibold text-paper">{c.challenge}</h4>
                  <p className="mt-2 text-sm text-haze">{c.problem}</p>
                </div>
                <p className="mt-4 border-t border-mist/12 pt-3 text-sm text-paper/90">
                  <strong className="font-semibold text-tape">Solution:</strong> {c.solution}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

