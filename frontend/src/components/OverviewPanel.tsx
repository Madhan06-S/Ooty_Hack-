import { ArrowRight, MapPin, Upload } from 'lucide-react';
import { CanopyScene3D } from './CanopyScene3D';
import type { IsolatedDatasetWorkspace } from '../utils/isolatedDatasetSolver';
import type { WorkspaceView } from './ReadingProgressBar';

interface OverviewPanelProps {
  workspace: IsolatedDatasetWorkspace;
  onNavigate: (view: WorkspaceView) => void;
}

export function OverviewPanel({ workspace, onNavigate }: OverviewPanelProps) {
  const { summary, leaderboard, auditSites } = workspace;
  const topModel = leaderboard[0];
  const topSites = auditSites.slice(0, 8);

  return (
    <section className="flex w-full flex-col gap-4 px-6 py-4 lg:h-[calc(100vh-110px)] lg:overflow-hidden lg:px-8">
      {/* 4 Full-Width KPI Cards */}
      <div className="grid shrink-0 grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5">
          <div className="text-xs font-medium text-[#64748B]">
            Model Accuracy
          </div>
          <div className="font-display mt-1 text-2xl font-bold text-[#0F172A] tabular-nums sm:text-3xl">
            {(topModel.accuracy * 100).toFixed(1)}%
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5">
          <div className="text-xs font-medium text-[#64748B]">
            Genuine Losses
          </div>
          <div className="font-display mt-1 text-2xl font-bold text-[#E11D48] tabular-nums sm:text-3xl">
            {summary.trends.GENUINE_LOSS}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5">
          <div className="text-xs font-medium text-[#64748B]">
            Priority Audit Sites
          </div>
          <div className="font-display mt-1 text-2xl font-bold text-[#059669] tabular-nums sm:text-3xl">
            {summary.audit.sitesSelected}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5">
          <div className="text-xs font-medium text-[#64748B]">
            Budget Allocated
          </div>
          <div className="font-display mt-1 text-2xl font-bold text-[#D97706] tabular-nums sm:text-3xl">
            {summary.audit.budgetUsed}/{summary.audit.budgetLimit}
          </div>
        </div>
      </div>

      {/* Full-Screen 12-Column Split: 3D Canopy Hero (8 cols) + Top Priority Sites (4 cols) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="relative min-h-[380px] lg:col-span-8 lg:h-full lg:min-h-0">
          <CanopyScene3D
            sites={auditSites}
            onSelectSite={() => onNavigate('audit')}
            heightClass="h-[380px] lg:h-full"
          />

          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-md">
            <div className="pointer-events-auto rounded-2xl border border-[#E2E8F0] bg-white/95 p-5 shadow-md backdrop-blur-md">
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                Beyond the Canopy
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                Wildlife monitoring and ranger audit planning for the Nilgiris
                forest reserve.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('audit')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#059669] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
                >
                  <span>Explore Audit Plan</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('solver')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                >
                  <Upload className="h-4 w-4 text-[#059669]" />
                  <span>Upload Data</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex min-h-[320px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 lg:col-span-4 lg:h-full lg:min-h-0">
          <div className="mb-3 flex shrink-0 items-center justify-between border-b border-[#F1F5F9] pb-3">
            <h2 className="text-base font-bold text-[#0F172A]">
              Top Priority Sites
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('audit')}
              className="cursor-pointer rounded-lg bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#059669] transition-colors hover:bg-[#D1FAE5]"
            >
              View all →
            </button>
          </div>

          <div className="min-h-0 flex-1 divide-y divide-[#F1F5F9] overflow-y-auto pr-1">
            {topSites.map((s, idx) => (
              <button
                key={s.site_id}
                type="button"
                onClick={() => onNavigate('audit')}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-[#F8FAFC]"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-xs font-semibold ${
                      idx === 0
                        ? 'bg-[#FFF1F2] text-[#E11D48]'
                        : 'bg-[#ECFDF5] text-[#059669]'
                    }`}
                  >
                    {s.rank}
                  </span>
                  <span className="font-mono text-sm font-semibold text-[#0F172A]">
                    {s.site_id}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                    <MapPin className="h-3 w-3 text-[#059669]" />
                    {s.region}
                  </span>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                    Score {s.priority_score.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    Cost {s.audit_cost}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
