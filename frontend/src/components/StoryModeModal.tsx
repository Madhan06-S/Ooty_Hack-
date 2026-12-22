import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, X } from 'lucide-react';
import { Button } from './ui/Button';
import type { IsolatedDatasetWorkspace } from '../utils/isolatedDatasetSolver';
import type { WorkspaceView } from './ReadingProgressBar';

interface StoryModeModalProps {
  open: boolean;
  onClose: () => void;
  workspace: IsolatedDatasetWorkspace;
  onNavigate: (view: WorkspaceView) => void;
}

export function StoryModeModal({
  open,
  onClose,
  workspace,
  onNavigate,
}: StoryModeModalProps) {
  const [step, setStep] = useState(0);
  if (!open) return null;

  const { summary, hotspotSite } = workspace;
  const w0 = workspace.waveDiagnostics[0];
  const w3 = workspace.waveDiagnostics[workspace.waveDiagnostics.length - 1];

  const steps = [
    {
      tag: 'Chapter 1 of 4 · The False Alarm',
      title: 'Raw sensor detections drop sharply by Wave 3',
      metric: `${((w0?.rawDetRate ?? 0.3342) * 100).toFixed(1)}% → ${((w3?.rawDetRate ?? 0.2188) * 100).toFixed(1)}%`,
      tone: 'text-[#E09F3E]',
      summary: `Across the ${summary.dataset.sites}-site transect, raw detections drop by Wave 3—making wildlife appear to vanish. Field logs show why: zero-minute surveys jumped from ${w0?.zeroActiveSurveys ?? 80} to ${w3?.zeroActiveSurveys ?? 190} while rain index climbed from ${w0?.meanRain ?? 0.334} to ${w3?.meanRain ?? 0.483}.`,
      targetView: 'trends' as WorkspaceView,
      targetLabel: 'Open Trends & Wave Chart',
    },
    {
      tag: 'Chapter 2 of 4 · Bias Correction',
      title: 'Weighting observations separates missing effort from real absence',
      metric: `${workspace.leaderboard[0].auroc.toFixed(4)} AUROC`,
      tone: 'text-[#4D9DE0]',
      summary: `We weight valid surveys by active minutes, rain, noise, obstruction, and species-modality suitability. In Wave 3, uncertainty rises to ${(w3?.meanUncertainty ?? 0.4762).toFixed(4)} instead of falsely declaring missing wildlife extinct (5-fold site-grouped CV, zero spatial leakage).`,
      targetView: 'models' as WorkspaceView,
      targetLabel: 'Open Models & Accuracy',
    },
    {
      tag: 'Chapter 3 of 4 · Real Ecological Losses',
      title: `Only ${summary.trends.GENUINE_LOSS} genuine local losses remain`,
      metric: `${summary.trends.GENUINE_LOSS} Losses @ ${hotspotSite?.site_id ?? 'SITE-074'}`,
      tone: 'text-[#E05A47]',
      summary: `Out of ${summary.dataset.totalPairs.toLocaleString()} site-species pairs, ${summary.trends.STABLE_OR_UNCERTAIN.toLocaleString()} are stable/uncertain, ${summary.trends.GENUINE_GAIN} show genuine recovery, and all ${summary.trends.GENUINE_LOSS} confirmed local losses converge at ${hotspotSite?.site_id ?? 'SITE-074'} (${hotspotSite?.region ?? 'CENTRAL'}).`,
      targetView: 'trends' as WorkspaceView,
      targetLabel: 'Inspect SITE-074 Drops',
    },
    {
      tag: 'Chapter 4 of 4 · Ranger Action Plan',
      title: `${summary.audit.sitesSelected} priority sites within ${summary.audit.budgetUsed}/${summary.audit.budgetLimit} budget units`,
      metric: `${summary.audit.sitesSelected} Sites Selected`,
      tone: 'text-[#2EAD78]',
      summary: `Respecting budget ≤ ${summary.audit.budgetLimit} units and ≥ 2 sites per region, the optimizer deploys rangers to SOUTH (${summary.audit.regions.SOUTH}), NORTH (${summary.audit.regions.NORTH}), and CENTRAL (${summary.audit.regions.CENTRAL}), ranking ${hotspotSite?.site_id ?? 'SITE-074'} #1 (score ${hotspotSite?.priority_score.toFixed(2) ?? '16.49'}, cost ${hotspotSite?.audit_cost ?? 1}).`,
      targetView: 'audit' as WorkspaceView,
      targetLabel: 'Open Full 26-Site Audit Plan',
    },
  ];

  const cur = steps[step];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Story Mode Walkthrough"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#24322B] bg-[#111915] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#24322B] pb-4">
          <div>
            <div className="text-[13px] font-medium text-[#2EAD78]">
              {cur.tag}
            </div>
            <h2 className="font-display mt-1 text-2xl font-semibold text-[#F2F6F3]">
              {cur.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Story Mode"
            className="cursor-pointer rounded-lg border border-[#24322B] bg-[#18231D] p-1.5 text-[#8E9B93] hover:text-[#F2F6F3]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-6 rounded-xl border border-[#24322B] bg-[#0A0F0C] p-5">
          <div className={`font-display text-3xl font-semibold ${cur.tone}`}>
            {cur.metric}
          </div>
          <p className="mt-3 text-[15px] leading-relaxed text-[#C2CCC5]">
            {cur.summary}
          </p>
        </div>

        {/* Step dots */}
        <div className="mb-6 flex items-center gap-2">
          {steps.map((s, idx) => (
            <button
              key={s.tag}
              type="button"
              onClick={() => setStep(idx)}
              aria-label={`Go to chapter ${idx + 1}`}
              className={`h-2 flex-1 cursor-pointer rounded-full transition-colors ${
                idx === step
                  ? 'bg-[#2EAD78]'
                  : idx < step
                    ? 'bg-[#2EAD78]/45'
                    : 'bg-[#24322B]'
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <Button
              variant="secondary"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous</span>
            </Button>
            {step < steps.length - 1 ? (
              <Button
                variant="primary"
                onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
              >
                <span>Next</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="primary" onClick={onClose}>
                <CheckCircle2 className="h-4 w-4" />
                <span>Finish Story</span>
              </Button>
            )}
          </div>

          <Button
            variant="ghost"
            onClick={() => {
              onNavigate(cur.targetView);
              onClose();
            }}
          >
            <span>{cur.targetLabel} →</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
