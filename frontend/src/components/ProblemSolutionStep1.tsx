import { CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import type { VerifiedSummary } from '../types/data';

interface ProblemSolutionStep1Props {
  summary: VerifiedSummary;
}

export function ProblemSolutionStep1({ summary }: ProblemSolutionStep1Props) {
  return (
    <section
      id="step-1"
      aria-label="Step 1: The Problem and Full Solution Overview for PS2 and Mission 02"
      className="scroll-mt-20 border-b border-[#252E29] bg-[#0B0E0C] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-3xl">
          <span className="font-mono text-xs tracking-[0.16em] text-[#4E8C6E] uppercase">
            Step 1 of 6 // The Problem &amp; Full Solution
          </span>
          <h2 className="font-editorial mt-2 text-3xl font-normal text-[#F2EFE9] sm:text-4xl">
            Unified offline wildlife AI (PS2) + bias-corrected population tracking (Mission 02)
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#B6BCB7] sm:text-base">
            Wildlife sensors miss animals when rain hits, cameras are blocked,
            or microphones log zero active minutes. Both core platform tracks
            work together completely offline to protect rare species and focus
            ranger field visits where losses are real.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Column A — PS2 Core Biodiversity AI Platform */}
          <article className="flex flex-col justify-between border border-[#252E29] bg-[#131815] p-7">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-[#252E29] pb-4">
                <div className="flex items-center gap-2.5">
                  <Layers className="h-4 w-4 text-[#4E8C6E]" />
                  <span className="font-mono text-xs tracking-wider text-[#4E8C6E] uppercase">
                    Column A — Core Track
                  </span>
                </div>
                <span className="font-mono text-xs text-[#9DA39E]">PS2</span>
              </div>

              <h3 className="font-editorial mt-5 text-2xl text-[#F2EFE9]">
                PS2 Core Biodiversity AI Platform
              </h3>

              <ul className="mt-5 space-y-3.5 text-[15px] leading-relaxed text-[#B6BCB7]">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#4E8C6E]" />
                  <span>
                    End-to-end offline multimodal pipeline processing both{' '}
                    <strong className="text-[#F2EFE9]">
                      audio recordings and camera-trap images
                    </strong>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#4E8C6E]" />
                  <span>
                    Frozen pretrained encoders (
                    <code className="font-mono text-xs text-[#F2EFE9]">
                      OpenCLIP ViT-B-32
                    </code>{' '}
                    +{' '}
                    <code className="font-mono text-xs text-[#F2EFE9]">
                      ResNet34
                    </code>{' '}
                    on Apple Silicon MPS) with automated quality filtering (blur,
                    brightness, and{' '}
                    <code className="font-mono text-xs text-[#F2EFE9]">
                      active_minutes
                    </code>{' '}
                    checks).
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#4E8C6E]" />
                  <span>
                    Open-set unknown pattern discovery combining a{' '}
                    <strong className="text-[#F2EFE9]">Mahalanobis gate</strong>{' '}
                    with{' '}
                    <strong className="text-[#F2EFE9]">UMAP + HDBSCAN</strong>{' '}
                    clustering.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#4E8C6E]" />
                  <span>
                    Validated on{' '}
                    <strong className="text-[#F2EFE9]">
                      {summary.cameraTrapValidation.imagesStreamed} real LILA BC
                      camera-trap images
                    </strong>
                    : {summary.cameraTrapValidation.clustersFound} clusters,{' '}
                    {summary.cameraTrapValidation.silhouetteScore} Silhouette
                    Score, {summary.cameraTrapValidation.outliers} outliers,{' '}
                    {summary.cameraTrapValidation.lowQualityFlagged}/
                    {summary.cameraTrapValidation.imagesStreamed} low-quality
                    frame flagged.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-6 border-t border-[#252E29] pt-4 font-mono text-xs text-[#4E8C6E]">
              STATUS: OFFLINE MULTIMODAL + OPEN-SET VERIFIED
            </div>
          </article>

          {/* Column B — Mission 02 Bonus (The Ghost Population) */}
          <article className="flex flex-col justify-between border border-[#252E29] bg-[#131815] p-7">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-[#252E29] pb-4">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#C89B3C]" />
                  <span className="font-mono text-xs tracking-wider text-[#C89B3C] uppercase">
                    Column B — Bonus Challenge
                  </span>
                </div>
                <span className="font-mono text-xs text-[#9DA39E]">
                  MISSION 02
                </span>
              </div>

              <h3 className="font-editorial mt-5 text-2xl text-[#F2EFE9]">
                Mission 02: The Ghost Population
              </h3>

              <ul className="mt-5 space-y-3.5 text-[15px] leading-relaxed text-[#B6BCB7]">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#C89B3C]" />
                  <span>
                    Sampling-bias-corrected occupancy model trained ONLY on CAL
                    sites ({summary.validation.folds}-fold{' '}
                    <code className="font-mono text-xs text-[#F2EFE9]">
                      GroupKFold
                    </code>{' '}
                    by{' '}
                    <code className="font-mono text-xs text-[#F2EFE9]">
                      site_id
                    </code>
                    , zero spatial leakage).
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#C89B3C]" />
                  <span>
                    Separates real local species losses from silent or broken
                    sensors across survey waves{' '}
                    <strong className="text-[#F2EFE9]">W0–W3</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#C89B3C]" />
                  <span>
                    Detects{' '}
                    <strong className="text-[#C84B31]">
                      {summary.trends.GENUINE_LOSS} genuine local losses
                    </strong>{' '}
                    (all at{' '}
                    <code className="font-mono text-xs text-[#F2EFE9]">
                      SITE-074
                    </code>
                    , CENTRAL: SP06, SP08, SP09),{' '}
                    <strong className="text-[#4E8C6E]">
                      {summary.trends.GENUINE_GAIN} genuine gains
                    </strong>
                    , and {summary.trends.STABLE_OR_UNCERTAIN.toLocaleString()}{' '}
                    stable/uncertain pairs.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#C89B3C]" />
                  <span>
                    Constrained field-audit optimizer:{' '}
                    <strong className="text-[#F2EFE9]">
                      {summary.audit.budgetUsed} / {summary.audit.budgetLimit}{' '}
                      budget units
                    </strong>
                    ,{' '}
                    <strong className="text-[#F2EFE9]">
                      {summary.audit.sitesSelected} sites selected
                    </strong>{' '}
                    (SOUTH: {summary.audit.regions.SOUTH}, NORTH:{' '}
                    {summary.audit.regions.NORTH}, CENTRAL:{' '}
                    {summary.audit.regions.CENTRAL}; satisfies ≥ 2 per region).
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-6 border-t border-[#252E29] pt-4 font-mono text-xs text-[#C89B3C]">
              STATUS: ZERO-LEAKAGE CV + CONSTRAINED AUDIT COMPLETE
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
