import { ArrowRight, CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import type { IsolatedDatasetWorkspace } from '../utils/isolatedDatasetSolver';
import type { WorkspaceView } from './ReadingProgressBar';

interface OverviewPanelProps {
  workspace: IsolatedDatasetWorkspace;
  onNavigate: (view: WorkspaceView) => void;
}

export function OverviewPanel({ workspace, onNavigate }: OverviewPanelProps) {
  const { summary, leaderboard, auditSites } = workspace;
  const topModel = leaderboard[0];
  const topThree = auditSites.slice(0, 3);
  const totalSelected = Math.max(summary.audit.sitesSelected, 1);

  return (
    <section
      aria-label="Executive Overview and Data Provenance"
      className="py-8 sm:py-10"
    >
      <div className="mx-auto max-w-7xl space-y-7 px-4 sm:px-6 lg:px-8">
        {/* Specular Hero Banner */}
        <div className="rounded-xl border border-[#222C36] bg-gradient-to-b from-[#17202A] to-[#121820] p-6 shadow-[0_1px_0_0_rgba(255,255,255,0.04)_inset,0_14px_32px_-16px_rgba(0,0,0,0.65)] sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#2EA073]/35 bg-[#2EA073]/10 px-3 py-1 text-xs font-medium text-[#2EA073]">
                Ooty Hacks 2026 · Problem Statement PS2 + Mission 02
              </div>
              <h1 className="font-display mt-3.5 text-3xl font-semibold tracking-tight text-[#F3F5F7] sm:text-4xl lg:text-[2.75rem]">
                Beyond the Canopy
              </h1>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#B0BAC5] sm:text-base">
                Discover what is truly disappearing, not merely what is no longer
                being detected. Offline multimodal wildlife recognition paired
                with bias-corrected occupancy and constrained ranger audit
                planning.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('audit')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#2EA073] px-4 py-2.5 text-sm font-semibold text-[#0D1117] transition-colors hover:bg-[#38B886]"
              >
                <span>View {summary.audit.sitesSelected}-Site Audit Plan</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('solver')}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#2A3642] bg-[#19222B] px-4 py-2.5 text-sm font-medium text-[#F3F5F7] transition-colors hover:border-[#2EA073]/60"
              >
                <span>Upload Dataset Folder</span>
              </button>
            </div>
          </div>
        </div>

        {/* 5 KPI Cards with Subtle Micro-Visuals */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {/* 1. AUROC */}
          <div className="flex flex-col justify-between rounded-xl border border-[#222C36] bg-[#141B22] p-5">
            <div>
              <div className="text-xs font-medium text-[#7D8996]">
                Optimized AUROC
              </div>
              <div className="font-display mt-2 text-3xl font-semibold text-[#2EA073] tabular-nums">
                {topModel.auroc.toFixed(4)}
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1F2A35]">
                <div
                  style={{ width: `${(topModel.auroc * 100).toFixed(1)}%` }}
                  className="h-full rounded-full bg-[#2EA073]"
                />
              </div>
            </div>
            <div className="mt-3 pt-2 text-xs text-[#B0BAC5]">
              Baseline: {summary.validation.auroc.toFixed(4)} · 5-fold GroupKFold
            </div>
          </div>

          {/* 2. Accuracy */}
          <div className="flex flex-col justify-between rounded-xl border border-[#222C36] bg-[#141B22] p-5">
            <div>
              <div className="text-xs font-medium text-[#7D8996]">
                Unseen-Site Accuracy
              </div>
              <div className="font-display mt-2 text-3xl font-semibold text-[#F3F5F7] tabular-nums">
                {(topModel.accuracy * 100).toFixed(2)}%
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1F2A35]">
                <div
                  style={{ width: `${(topModel.accuracy * 100).toFixed(1)}%` }}
                  className="h-full rounded-full bg-[#5D8AA8]"
                />
              </div>
            </div>
            <div className="mt-3 pt-2 text-xs text-[#B0BAC5]">
              Macro-F1: {topModel.macro_f1.toFixed(4)} (Base:{' '}
              {summary.validation.macroF1.toFixed(4)})
            </div>
          </div>

          {/* 3. Calibration */}
          <div className="flex flex-col justify-between rounded-xl border border-[#222C36] bg-[#141B22] p-5">
            <div>
              <div className="text-xs font-medium text-[#7D8996]">
                Calibration (Brier)
              </div>
              <div className="font-display mt-2 text-3xl font-semibold text-[#F3F5F7] tabular-nums">
                {topModel.brier.toFixed(4)}
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1F2A35]">
                <div
                  style={{
                    width: `${Math.max(100 - topModel.brier * 400, 15)}%`,
                  }}
                  className="h-full rounded-full bg-[#2EA073]/80"
                />
              </div>
            </div>
            <div className="mt-3 pt-2 text-xs text-[#B0BAC5]">
              Baseline: {summary.validation.brier.toFixed(4)} · lower is better
            </div>
          </div>

          {/* 4. Genuine Losses */}
          <div className="flex flex-col justify-between rounded-xl border border-[#E05A47]/35 bg-[#141B22] p-5">
            <div>
              <div className="text-xs font-medium text-[#7D8996]">
                Genuine Local Losses
              </div>
              <div className="mt-2 flex items-center gap-3">
                <span className="font-display text-3xl font-semibold text-[#E05A47] tabular-nums">
                  {summary.trends.GENUINE_LOSS}
                </span>
                <div className="flex gap-1">
                  {Array.from({
                    length: Math.min(Math.max(summary.trends.GENUINE_LOSS, 1), 6),
                  }).map((_, idx) => (
                    <span
                      key={idx}
                      className="h-2 w-2 rounded-full bg-[#E05A47]"
                    />
                  ))}
                </div>
              </div>
              <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-[#1F2A35]">
                <div
                  style={{ width: '96%' }}
                  className="h-full bg-[#384756]"
                />
                <div style={{ width: '2%' }} className="h-full bg-[#2EA073]" />
                <div style={{ width: '2%' }} className="h-full bg-[#E05A47]" />
              </div>
            </div>
            <div className="mt-3 pt-2 text-xs text-[#B0BAC5]">
              {summary.trends.GENUINE_GAIN} gains ·{' '}
              {summary.trends.STABLE_OR_UNCERTAIN.toLocaleString()} stable
            </div>
          </div>

          {/* 5. Audit Plan */}
          <div className="flex flex-col justify-between rounded-xl border border-[#222C36] bg-[#141B22] p-5">
            <div>
              <div className="text-xs font-medium text-[#7D8996]">
                Audit Plan Selected
              </div>
              <div className="font-display mt-2 text-3xl font-semibold text-[#D99B38] tabular-nums">
                {summary.audit.sitesSelected} Sites
              </div>
              <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-[#1F2A35]">
                <div
                  style={{
                    width: `${(summary.audit.regions.SOUTH / totalSelected) * 100}%`,
                  }}
                  className="h-full bg-[#2EA073]"
                />
                <div
                  style={{
                    width: `${(summary.audit.regions.NORTH / totalSelected) * 100}%`,
                  }}
                  className="h-full bg-[#5D8AA8]"
                />
                <div
                  style={{
                    width: `${(summary.audit.regions.CENTRAL / totalSelected) * 100}%`,
                  }}
                  className="h-full bg-[#E05A47]"
                />
              </div>
            </div>
            <div className="mt-3 pt-2 text-xs text-[#B0BAC5]">
              {summary.audit.budgetUsed}/{summary.audit.budgetLimit} units · S:
              {summary.audit.regions.SOUTH} N:{summary.audit.regions.NORTH} C:
              {summary.audit.regions.CENTRAL}
            </div>
          </div>
        </div>

        {/* PS2 + Mission 02 Unified Platform Summary */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6">
            <div className="flex items-center justify-between border-b border-[#222C36] pb-4">
              <div className="flex items-center gap-2.5">
                <Layers className="h-4 w-4 text-[#2EA073]" />
                <h2 className="text-lg font-semibold text-[#F3F5F7]">
                  PS2 Core Biodiversity AI Platform
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('models')}
                className="cursor-pointer rounded-md bg-[#19222B] px-2.5 py-1 text-xs font-medium text-[#2EA073] hover:bg-[#1F2A35]"
              >
                Inspect Models →
              </button>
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
                  on Apple Silicon MPS with quality checks.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2EA073]" />
                <span>
                  Open-set unknown discovery via Mahalanobis gate + UMAP +
                  HDBSCAN clustering.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2EA073]" />
                <span>
                  Validated on{' '}
                  <strong className="text-[#F3F5F7]">
                    {summary.cameraTrapValidation.imagesStreamed} LILA BC
                    camera-trap images
                  </strong>
                  : {summary.cameraTrapValidation.clustersFound} clusters,{' '}
                  {summary.cameraTrapValidation.silhouetteScore} Silhouette,{' '}
                  {summary.cameraTrapValidation.outliers} outliers,{' '}
                  {summary.cameraTrapValidation.lowQualityFlagged}/200 flagged.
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
              <button
                type="button"
                onClick={() => onNavigate('trends')}
                className="cursor-pointer rounded-md bg-[#19222B] px-2.5 py-1 text-xs font-medium text-[#D99B38] hover:bg-[#1F2A35]"
              >
                Inspect Trends →
              </button>
            </div>

            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#B0BAC5]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D99B38]" />
                <span>
                  Trained exclusively on CAL labels via 5-fold{' '}
                  <span className="font-mono text-xs text-[#F3F5F7]">
                    GroupKFold(site_id)
                  </span>{' '}
                  across{' '}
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
                  Pinpoints{' '}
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
                  </strong>
                  .
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D99B38]" />
                <span>
                  Optimizes{' '}
                  <strong className="text-[#F3F5F7]">
                    {summary.audit.budgetUsed} / {summary.audit.budgetLimit}{' '}
                    budget units
                  </strong>{' '}
                  across{' '}
                  <strong className="text-[#F3F5F7]">
                    {summary.audit.sitesSelected} sites
                  </strong>{' '}
                  (SOUTH {summary.audit.regions.SOUTH}, NORTH{' '}
                  {summary.audit.regions.NORTH}, CENTRAL{' '}
                  {summary.audit.regions.CENTRAL}).
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Top 3 Priority Sites Quick Strip + Provenance */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F3F5F7]">
                Top Priority Sites (Active Folder)
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('audit')}
                className="cursor-pointer text-xs font-medium text-[#2EA073] hover:underline"
              >
                Full Table →
              </button>
            </div>
            <div className="space-y-2.5">
              {topThree.map((s, idx) => (
                <div
                  key={s.site_id}
                  className="flex items-center justify-between rounded-lg border border-[#222C36] bg-[#0D1117] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`font-mono font-semibold ${
                        idx === 0 ? 'text-[#E05A47]' : 'text-[#2EA073]'
                      }`}
                    >
                      #{s.rank}
                    </span>
                    <span className="font-mono font-semibold text-[#F3F5F7]">
                      {s.site_id}
                    </span>
                    <span className="text-[#7D8996]">{s.region}</span>
                  </div>
                  <div className="font-mono text-[#B0BAC5] tabular-nums">
                    Score {s.priority_score.toFixed(2)} · Cost {s.audit_cost}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#F3F5F7]">
                Verified Data Provenance
              </h2>
              <span className="font-mono text-xs text-[#7D8996]">
                {workspace.folderPath}
              </span>
            </div>
            <div className="space-y-3 text-sm text-[#B0BAC5]">
              <p>
                <strong className="text-[#F3F5F7]">Official 6 CSVs:</strong>{' '}
                <span className="font-mono text-xs text-[#F3F5F7]">
                  sites.csv
                </span>{' '}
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
                (2,400 CAL). Grid: 9,728 observations (2,400 CAL / 7,328
                BLIND).
              </p>
              <p className="text-xs text-[#7D8996]">
                <strong className="text-[#D99B38]">
                  Pipeline Smoke Test Note:
                </strong>{' '}
                An 18-sample synthetic test is used ONLY to verify end-to-end
                code execution (not reported as field accuracy).
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
