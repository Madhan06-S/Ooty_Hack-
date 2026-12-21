import { ArrowRight, CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import type { IsolatedDatasetWorkspace } from '../utils/isolatedDatasetSolver';
import type { WorkspaceView } from './ReadingProgressBar';

interface OverviewPanelProps {
  workspace: IsolatedDatasetWorkspace;
  onNavigate: (view: WorkspaceView) => void;
}

export function OverviewPanel({ workspace, onNavigate }: OverviewPanelProps) {
  const { summary, leaderboard } = workspace;
  const topModel = leaderboard[0];

  const kpis = [
    {
      label: 'Optimized AUROC',
      value: topModel.auroc.toFixed(4),
      sub: `Baseline: ${summary.validation.auroc.toFixed(4)} · 5-fold GroupKFold`,
      accent: 'text-[#2EA073]',
    },
    {
      label: 'Unseen-Site Accuracy',
      value: `${(topModel.accuracy * 100).toFixed(2)}%`,
      sub: `Macro-F1: ${topModel.macro_f1.toFixed(4)} (Baseline: ${summary.validation.macroF1.toFixed(4)})`,
      accent: 'text-[#F3F5F7]',
    },
    {
      label: 'Calibration (Brier)',
      value: topModel.brier.toFixed(4),
      sub: `Baseline: ${summary.validation.brier.toFixed(4)} · lower is better`,
      accent: 'text-[#F3F5F7]',
    },
    {
      label: 'Genuine Local Losses',
      value: String(summary.trends.GENUINE_LOSS),
      sub: `${summary.trends.GENUINE_GAIN} gains · ${summary.trends.STABLE_OR_UNCERTAIN.toLocaleString()} stable/uncertain`,
      accent: 'text-[#E05A47]',
    },
    {
      label: 'Audit Plan Selected',
      value: `${summary.audit.sitesSelected} Sites`,
      sub: `${summary.audit.budgetUsed}/${summary.audit.budgetLimit} units · S:${summary.audit.regions.SOUTH} N:${summary.audit.regions.NORTH} C:${summary.audit.regions.CENTRAL}`,
      accent: 'text-[#D99B38]',
    },
  ];

  return (
    <section
      aria-label="Executive Overview and Data Provenance"
      className="py-10 sm:py-12"
    >
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        {/* Clean Hero Header Card */}
        <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#2EA073]/35 bg-[#2EA073]/10 px-3 py-1 text-xs font-medium text-[#2EA073]">
                Ooty Hacks 2026 · Problem Statement PS2 + Mission 02
              </div>
              <h1 className="font-display mt-4 text-3xl font-semibold tracking-tight text-[#F3F5F7] sm:text-5xl">
                Beyond the Canopy
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[#B0BAC5]">
                Discover what is truly disappearing, not merely what is no longer
                being detected. Offline multimodal wildlife inference paired
                with sampling-bias correction and constrained ranger audit
                planning.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('audit')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#2EA073] px-4 py-2.5 text-sm font-medium text-[#0D1117] transition-colors hover:bg-[#38B886]"
              >
                <span>View {summary.audit.sitesSelected}-Site Audit Plan</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('solver')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#222C36] bg-[#19222B] px-4 py-2.5 text-sm font-medium text-[#F3F5F7] transition-colors hover:border-[#2EA073]/60"
              >
                <span>Upload New Dataset Folder</span>
              </button>
            </div>
          </div>
        </div>

        {/* 5 KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {kpis.map((k) => (
            <div
              key={k.label}
              className="flex flex-col justify-between rounded-xl border border-[#222C36] bg-[#141B22] p-5"
            >
              <div>
                <div className="text-xs font-medium text-[#7D8996]">
                  {k.label}
                </div>
                <div
                  className={`font-display mt-2 text-3xl font-semibold tabular-nums ${k.accent}`}
                >
                  {k.value}
                </div>
              </div>
              <div className="mt-3 border-t border-[#222C36] pt-3 text-xs text-[#B0BAC5]">
                {k.sub}
              </div>
            </div>
          ))}
        </div>

        {/* PS2 + Mission 02 Unified Comparison */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6">
            <div className="flex items-center justify-between border-b border-[#222C36] pb-4">
              <div className="flex items-center gap-2.5">
                <Layers className="h-4 w-4 text-[#2EA073]" />
                <h2 className="text-lg font-semibold text-[#F3F5F7]">
                  PS2 Core Biodiversity AI Platform
                </h2>
              </div>
              <span className="rounded-md bg-[#19222B] px-2.5 py-1 font-mono text-xs text-[#2EA073]">
                Multimodal + Open-Set
              </span>
            </div>

            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#B0BAC5]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2EA073]" />
                <span>
                  Offline audio + camera-trap pipeline using frozen{' '}
                  <span className="font-mono text-xs text-[#F3F5F7]">
                    OpenCLIP ViT-B-32
                  </span>{' '}
                  +{' '}
                  <span className="font-mono text-xs text-[#F3F5F7]">
                    ResNet34
                  </span>{' '}
                  on Apple Silicon MPS with blur, brightness, and active-minute
                  filtering.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2EA073]" />
                <span>
                  Open-set unknown discovery combining a Mahalanobis distance
                  gate with UMAP + HDBSCAN clustering.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2EA073]" />
                <span>
                  Validated on{' '}
                  <strong className="text-[#F3F5F7]">
                    {summary.cameraTrapValidation.imagesStreamed} streamed LILA
                    BC camera-trap images
                  </strong>
                  : {summary.cameraTrapValidation.clustersFound} clusters,{' '}
                  {summary.cameraTrapValidation.silhouetteScore} Silhouette
                  Score, {summary.cameraTrapValidation.outliers} outliers,{' '}
                  {summary.cameraTrapValidation.lowQualityFlagged}/200
                  low-quality frame flagged.
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6">
            <div className="flex items-center justify-between border-b border-[#222C36] pb-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#D99B38]" />
                <h2 className="text-lg font-semibold text-[#F3F5F7]">
                  Mission 02: The Ghost Population
                </h2>
              </div>
              <span className="rounded-md bg-[#19222B] px-2.5 py-1 font-mono text-xs text-[#D99B38]">
                Bias-Corrected + Audit
              </span>
            </div>

            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#B0BAC5]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D99B38]" />
                <span>
                  Trained exclusively on CAL records via 5-fold{' '}
                  <span className="font-mono text-xs text-[#F3F5F7]">
                    GroupKFold(site_id)
                  </span>{' '}
                  with zero spatial leakage across{' '}
                  <strong className="text-[#F3F5F7]">
                    {summary.dataset.sites} sites × {summary.dataset.species}{' '}
                    species × {summary.dataset.waves} waves
                  </strong>
                  .
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D99B38]" />
                <span>
                  Isolates{' '}
                  <strong className="text-[#E05A47]">
                    {summary.trends.GENUINE_LOSS} genuine local losses
                  </strong>{' '}
                  (at{' '}
                  <span className="font-mono text-xs text-[#F3F5F7]">
                    {workspace.hotspotSite?.site_id ?? 'SITE-074'}
                  </span>
                  : SP06, SP08, SP09) and{' '}
                  <strong className="text-[#2EA073]">
                    {summary.trends.GENUINE_GAIN} genuine gains
                  </strong>{' '}
                  from {summary.trends.STABLE_OR_UNCERTAIN.toLocaleString()}{' '}
                  stable/uncertain pairs.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D99B38]" />
                <span>
                  Allocates{' '}
                  <strong className="text-[#F3F5F7]">
                    {summary.audit.budgetUsed} / {summary.audit.budgetLimit}{' '}
                    budget units
                  </strong>{' '}
                  across{' '}
                  <strong className="text-[#F3F5F7]">
                    {summary.audit.sitesSelected} priority sites
                  </strong>{' '}
                  (SOUTH {summary.audit.regions.SOUTH}, NORTH{' '}
                  {summary.audit.regions.NORTH}, CENTRAL{' '}
                  {summary.audit.regions.CENTRAL}; ≥ 2 per region).
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Concise Data Provenance Strip */}
        <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#F3F5F7]">
              Verified Data Provenance
            </h2>
            <span className="font-mono text-xs text-[#7D8996]">
              {workspace.folderPath}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 text-sm text-[#B0BAC5] md:grid-cols-2">
            <p>
              <strong className="text-[#F3F5F7]">Mission 02 Official CSVs:</strong>{' '}
              <span className="font-mono text-xs text-[#F3F5F7]">sites.csv</span>{' '}
              (120),{' '}
              <span className="font-mono text-xs text-[#F3F5F7]">
                species.csv
              </span>{' '}
              (10),{' '}
              <span className="font-mono text-xs text-[#F3F5F7]">
                surveys.csv
              </span>{' '}
              (5,864),{' '}
              <span className="font-mono text-xs text-[#F3F5F7]">
                detector_outputs.csv
              </span>{' '}
              (58,637),{' '}
              <span className="font-mono text-xs text-[#F3F5F7]">
                habitat_by_wave.csv
              </span>{' '}
              (492),{' '}
              <span className="font-mono text-xs text-[#F3F5F7]">
                reference_occupancy.csv
              </span>{' '}
              (2,400 CAL). Grid: 9,728 observations (2,400 CAL / 7,328 BLIND).
            </p>
            <p>
              <strong className="text-[#F3F5F7]">
                Vision Validation &amp; Smoke Test Note:
              </strong>{' '}
              200 streamed LILA BC camera-trap images (3 clusters, 0.819
              Silhouette, 0 outliers, 1/200 flagged). An 18-sample synthetic
              smoke test is used solely to verify end-to-end execution, never
              reported as field accuracy.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
