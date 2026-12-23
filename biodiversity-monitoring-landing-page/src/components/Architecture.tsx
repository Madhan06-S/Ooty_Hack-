const STEPS = [
  {
    n: "01",
    title: "Field data",
    detail: "Camera-trap photos, audio clips, and survey sheets collected by teams on the ground.",
    tags: ["Camera traps", "Audio clips", "Survey sheets"],
  },
  {
    n: "02",
    title: "Models",
    detail:
      "YOLO and OpenCLIP find animals in photos. ResNet34 reads calls in audio. UMAP and HDBSCAN keep unknown species separate.",
    tags: ["YOLOv11n + OpenCLIP", "ResNet34", "UMAP + HDBSCAN"],
  },
  {
    n: "03",
    title: "Occupancy models",
    detail:
      "Seven models and a calibrated stack estimate which species are present at each site. Platt scaling calibrates the scores, and they correct for places the teams could not reach.",
    tags: ["7 models + calibrated stack", "Site-grouped validation", "Bias correction"],
  },
  {
    n: "04",
    title: "Outputs",
    detail:
      "Site-by-site presence, real losses and gains, a ghost population estimate, and an audit plan that fits the budget.",
    tags: ["Presence by site", "Losses and gains", "Ghost population", "Audit plan"],
  },
];

export function Architecture() {
  return (
    <section id="architecture" className="border-t border-ink/12 bg-mist pt-16 pb-20 md:pt-24 md:pb-28">
      <div className="shell">
        <div className="max-w-[44rem]">
          <p className="type-note font-semibold tracking-wide text-tape-deep uppercase" data-rise>
            Architecture
          </p>
          <h2 className="type-title mt-2" data-rise="1">
            How the system works
          </h2>
          <p className="type-lead mt-4 text-soft" data-rise="2">
            Four steps turn a forest photo, an audio clip, or a survey sheet into a field plan. All steps run offline
            on your device.
          </p>
        </div>

        <ol className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STEPS.map((s, i) => (
            <li
              key={s.n}
              className="relative flex flex-col rounded-[0.45rem] border border-ink/14 bg-paper p-6"
              data-rise={String(i + 1)}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs font-semibold tracking-wider text-shola">{s.n}</span>
                {i < STEPS.length - 1 && (
                  <span aria-hidden className="hidden text-soft xl:block">
                    &rarr;
                  </span>
                )}
              </div>
              <h3 className="type-heading mt-2 text-ink">{s.title}</h3>
              <p className="mt-2.5 text-[0.98rem] text-soft">{s.detail}</p>
              <div className="mt-5 flex flex-wrap gap-2 pt-0">
                {s.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[0.3rem] border border-ink/15 bg-mist/60 px-2.5 py-1 font-mono text-xs font-medium text-ink"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ol>

        <p className="type-note mt-8 text-soft" data-rise>
          No images, audio, or survey data go to a server. The dashboard runs the same pipeline on your computer.
        </p>
      </div>
    </section>
  );
}
