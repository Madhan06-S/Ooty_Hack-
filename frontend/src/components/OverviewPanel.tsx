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
  const topSites = auditSites.slice(0, 5);

  return (
    <section className="py-8 sm:py-10">
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        {/* Clean Interactive 3D Hero */}
        <div className="relative">
          <CanopyScene3D
            sites={auditSites}
            onSelectSite={() => onNavigate('audit')}
          />

          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:max-w-md">
            <div className="pointer-events-auto rounded-2xl border border-[#E2E8F0] bg-white/95 p-6 shadow-md backdrop-blur-md">
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
                Beyond the Canopy
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                Wildlife monitoring and ranger audit planning for the Nilgiris
                forest reserve.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('audit')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#059669] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
                >
                  <span>Explore Audit Plan</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('solver')}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                >
                  <Upload className="h-4 w-4 text-[#059669]" />
                  <span>Upload Data</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Clean KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="text-xs font-medium text-[#64748B]">
              Model Accuracy
            </div>
            <div className="font-display mt-1.5 text-3xl font-bold text-[#0F172A] tabular-nums">
              {(topModel.accuracy * 100).toFixed(1)}%
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="text-xs font-medium text-[#64748B]">
              Genuine Losses
            </div>
            <div className="font-display mt-1.5 text-3xl font-bold text-[#E11D48] tabular-nums">
              {summary.trends.GENUINE_LOSS}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="text-xs font-medium text-[#64748B]">
              Priority Audit Sites
            </div>
            <div className="font-display mt-1.5 text-3xl font-bold text-[#059669] tabular-nums">
              {summary.audit.sitesSelected}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="text-xs font-medium text-[#64748B]">
              Budget Allocated
            </div>
            <div className="font-display mt-1.5 text-3xl font-bold text-[#D97706] tabular-nums">
              {summary.audit.budgetUsed}/{summary.audit.budgetLimit}
            </div>
          </div>
        </div>

        {/* Clean Top Priority Sites List */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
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

          <div className="divide-y divide-[#F1F5F9]">
            {topSites.map((s, idx) => (
              <button
                key={s.site_id}
                type="button"
                onClick={() => onNavigate('audit')}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-3 text-left transition-colors hover:bg-[#F8FAFC]"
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
