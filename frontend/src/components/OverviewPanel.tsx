import { Fragment, lazy, Suspense, useState } from 'react';
import {
  ArrowRight,
  AudioLines,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  SearchCheck,
} from 'lucide-react';
import type { AuditSiteRow } from '../types/data';
import type { IsolatedDatasetWorkspace } from '../utils/isolatedDatasetSolver';
import type { WorkspaceView } from './ReadingProgressBar';
import { Card } from './ui/Card';
import { KpiCard } from './ui/KpiCard';
import { Button } from './ui/Button';
import { SidePanel } from './ui/SidePanel';

const NilgirisTerrain3D = lazy(() =>
  import('./NilgirisTerrain3D').then((m) => ({ default: m.NilgirisTerrain3D }))
);

interface OverviewPanelProps {
  workspace: IsolatedDatasetWorkspace;
  onNavigate: (view: WorkspaceView) => void;
}

export function OverviewPanel({ workspace, onNavigate }: OverviewPanelProps) {
  const { summary, leaderboard, auditSites, hotspotSite } = workspace;
  const topModel = leaderboard[0];
  const [selectedSite, setSelectedSite] = useState<AuditSiteRow | null>(null);

  const aurocDelta = (topModel.auroc - summary.validation.auroc).toFixed(4);
  const f1Delta = (topModel.macro_f1 - summary.validation.macroF1).toFixed(4);
  const brierDelta = (summary.validation.brier - topModel.brier).toFixed(4);

  const pipelineNodes = [
    {
      icon: AudioLines,
      step: 'Audio + Camera',
      detail: `${summary.dataset.sites} sites`,
      tone: 'text-[#2EAD78]',
    },
    {
      icon: Brain,
      step: 'Recognition',
      detail: 'OpenCLIP',
      tone: 'text-[#7D9EBA]',
    },
    {
      icon: SearchCheck,
      step: 'Discovery',
      detail: `${summary.cameraTrapValidation.clustersFound} clusters`,
      tone: 'text-[#7D9EBA]',
    },
    {
      icon: CheckCircle2,
      step: 'Occupancy',
      detail: topModel.auroc.toFixed(4),
      tone: 'text-[#2EAD78]',
    },
    {
      icon: ClipboardCheck,
      step: 'Audit Plan',
      detail: `${summary.audit.sitesSelected}/${summary.audit.budgetLimit}u`,
      tone: 'text-[#E09F3E]',
    },
  ];

  const top8Sites = auditSites.slice(0, 8);

  return (
    <section
      aria-label="Overview Dashboard"
      className="flex flex-col gap-3 px-6 py-3 lg:h-[calc(100vh-56px)] lg:overflow-hidden lg:px-8"
    >
      {/* Compact Headline + Primary CTA */}
      <div className="flex shrink-0 flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-xl font-semibold text-[#F2F6F3] sm:text-2xl">
            Separating true wildlife loss from broken sensors across{' '}
            {summary.dataset.sites} sites
          </h1>
          <p className="text-[13px] text-[#C2CCC5]">
            {summary.trends.GENUINE_LOSS} genuine losses found (all at{' '}
            <span className="font-mono text-[#E05A47]">
              {hotspotSite?.site_id ?? 'SITE-074'}
            </span>
            ); {summary.audit.sitesSelected} priority sites scheduled within{' '}
            {summary.audit.budgetUsed}/{summary.audit.budgetLimit} units.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => onNavigate('audit')}
          className="shrink-0"
        >
          <span>View {summary.audit.sitesSelected}-Site Audit Plan</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Half-Height KPI Strip: Quiet Model Metrics + Prominent Conservation Alerts */}
      <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          label="Optimized AUROC"
          value={topModel.auroc.toFixed(4)}
          numericValue={topModel.auroc}
          decimals={4}
          comparison={`+${aurocDelta} vs ${summary.validation.auroc.toFixed(4)} base`}
          tooltip="Area Under ROC Curve on 5-fold site-grouped cross-validation (held-out sites, zero spatial leakage)."
          tone="model"
        />
        <KpiCard
          label="Unseen-Site Accuracy"
          value={`${(topModel.accuracy * 100).toFixed(2)}%`}
          numericValue={topModel.accuracy * 100}
          decimals={2}
          suffix="%"
          comparison={`Macro-F1 ${topModel.macro_f1.toFixed(4)} (+${f1Delta})`}
          tooltip="Out-of-fold classification accuracy across unseen CAL sites; Macro-F1 balances rare and common species."
          tone="model"
        />
        <KpiCard
          label="Calibration (Brier)"
          value={topModel.brier.toFixed(4)}
          numericValue={topModel.brier}
          decimals={4}
          comparison={`-${brierDelta} error vs ${summary.validation.brier.toFixed(4)}`}
          tooltip="Mean squared error of predicted occupancy probabilities vs real CAL observations (lower is better)."
          tone="model"
        />
        <KpiCard
          label="Genuine Losses"
          value={String(summary.trends.GENUINE_LOSS)}
          numericValue={summary.trends.GENUINE_LOSS}
          decimals={0}
          comparison={`W0→W3 · ${summary.trends.GENUINE_GAIN} gains · ${summary.trends.STABLE_OR_UNCERTAIN.toLocaleString()} stable`}
          tooltip="Site-species pairs with bias-corrected occupancy drop <= -0.25 across 1,200 pairs (W0 to W3)."
          tone="loss"
          prominent
        />
        <KpiCard
          label="Audit Plan Selected"
          value={`${summary.audit.sitesSelected} Sites`}
          numericValue={summary.audit.sitesSelected}
          decimals={0}
          suffix=" Sites"
          comparison={`${summary.audit.budgetUsed}/${summary.audit.budgetLimit} units · S:${summary.audit.regions.SOUTH} N:${summary.audit.regions.NORTH} C:${summary.audit.regions.CENTRAL}`}
          tooltip="Constrained greedy selection maximizing conservation priority per unit cost (budget <= 30, >= 2 sites per region)."
          tone="audit"
          prominent
        />
      </div>

      {/* 12-Column Stretched Main Workspace: 8-Col 3D Terrain Hero + 4-Col Priority Sites */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="min-h-[340px] lg:col-span-8 lg:h-full lg:min-h-0">
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center rounded-2xl border border-[#24322B] bg-[#111915] text-[14px] text-[#8E9B93]">
                Initializing 3D Nilgiris terrain...
              </div>
            }
          >
            <NilgirisTerrain3D
              sites={auditSites}
              selectedSiteId={selectedSite?.site_id ?? null}
              onSelectSite={setSelectedSite}
              hotspotSiteId={hotspotSite?.site_id}
            />
          </Suspense>
        </div>

        <div className="min-h-[320px] lg:col-span-4 lg:h-full lg:min-h-0">
          {selectedSite ? (
            <SidePanel
              title={selectedSite.site_id}
              subtitle={`${selectedSite.region} · Rank #${selectedSite.rank}`}
              onClose={() => setSelectedSite(null)}
            >
              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <div className="rounded-xl border border-[#24322B] bg-[#0A0F0C] p-3">
                  <div className="text-[#8E9B93]">Elevation</div>
                  <div className="font-mono mt-1 text-lg font-semibold text-[#F2F6F3]">
                    {selectedSite.elevation_m} m
                  </div>
                </div>
                <div className="rounded-xl border border-[#24322B] bg-[#0A0F0C] p-3">
                  <div className="text-[#8E9B93]">Priority Score</div>
                  <div className="font-mono mt-1 text-lg font-semibold text-[#E09F3E]">
                    {selectedSite.priority_score.toFixed(2)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#24322B] bg-[#0A0F0C] p-3">
                  <div className="text-[#8E9B93]">Audit Cost</div>
                  <div className="font-mono mt-1 text-lg font-semibold text-[#F2F6F3]">
                    {selectedSite.audit_cost} unit
                    {selectedSite.audit_cost > 1 ? 's' : ''}
                  </div>
                </div>
                <div className="rounded-xl border border-[#24322B] bg-[#0A0F0C] p-3">
                  <div className="text-[#8E9B93]">Audit Status</div>
                  <div
                    className={`mt-1 text-base font-semibold ${
                      selectedSite.selected_for_audit
                        ? 'text-[#2EAD78]'
                        : 'text-[#8E9B93]'
                    }`}
                  >
                    {selectedSite.selected_for_audit ? 'Selected' : 'Not selected'}
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#24322B] bg-[#0A0F0C] p-3.5 text-[14px] text-[#C2CCC5]">
                <div className="text-[13px] font-medium text-[#8E9B93]">
                  Why this site?
                </div>
                <p className="mt-1 text-[#F2F6F3]">{selectedSite.reason}</p>
              </div>

              <div className="mt-4 flex justify-end">
                <Button variant="primary" onClick={() => onNavigate('audit')}>
                  <span>Open in Audit Plan</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </SidePanel>
          ) : (
            <Card className="flex h-full min-h-0 flex-col p-4">
              <div className="flex shrink-0 items-center justify-between border-b border-[#24322B] pb-2.5">
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] font-semibold text-[#F2F6F3]">
                    Top 8 Priority Sites
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('audit')}
                  className="cursor-pointer text-[13px] font-medium text-[#2EAD78] hover:underline"
                >
                  All {summary.audit.sitesSelected} Selected →
                </button>
              </div>

              <div className="my-2 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
                {top8Sites.map((s, idx) => {
                  const isLoss =
                    s.site_id === hotspotSite?.site_id ||
                    s.reason.toLowerCase().includes('loss');
                  return (
                    <button
                      key={s.site_id}
                      type="button"
                      onClick={() => setSelectedSite(s)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors ${
                        idx === 0 || isLoss
                          ? 'border-[#E05A47]/45 bg-[#E05A47]/12 hover:border-[#E05A47]'
                          : 'border-[#24322B] bg-[#0A0F0C] hover:border-[#2EAD78]/60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <MapPin
                          className={`h-4 w-4 shrink-0 ${
                            isLoss ? 'text-[#E05A47]' : 'text-[#E09F3E]'
                          }`}
                        />
                        <div>
                          <div className="font-mono text-[13px] font-semibold text-[#F2F6F3]">
                            #{s.rank} {s.site_id}
                          </div>
                          <div className="text-[12px] text-[#8E9B93]">
                            {s.region} · Elev {s.elevation_m} m
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-mono text-[13px]">
                        <div className="font-semibold text-[#F2F6F3]">
                          {s.priority_score.toFixed(2)}
                        </div>
                        <div className="text-[12px] text-[#8E9B93]">
                          Cost {s.audit_cost}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="shrink-0 border-t border-[#24322B] pt-2 text-[12px] text-[#8E9B93]">
                Hover a 3D pin for metrics or click any site to inspect details.
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Slim Connected Line Pipeline Strip (Strictly Single-Line on Desktop) */}
      <nav
        aria-label="End-to-End Wildlife Intelligence Pipeline"
        className="flex shrink-0 flex-nowrap items-center justify-between gap-2 overflow-x-auto rounded-xl border border-[#24322B]/80 bg-[#111915]/85 px-4 py-2 text-[13px]"
      >
        {pipelineNodes.map((node, idx) => {
          const Icon = node.icon;
          return (
            <Fragment key={node.step}>
              <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                <Icon className={`h-3.5 w-3.5 shrink-0 ${node.tone}`} />
                <span className="font-semibold text-[#F2F6F3]">
                  {idx + 1}. {node.step}
                </span>
                <span className="hidden text-[#8E9B93] xl:inline">
                  ({node.detail})
                </span>
              </div>
              {idx < pipelineNodes.length - 1 && (
                <div className="hidden min-w-[18px] flex-1 items-center px-1 lg:flex">
                  <div className="h-px w-full bg-[#24322B]" />
                  <ArrowRight className="ml-1 h-3.5 w-3.5 shrink-0 text-[#4F6358]" />
                </div>
              )}
            </Fragment>
          );
        })}
      </nav>
    </section>
  );
}
