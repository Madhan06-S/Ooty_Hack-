import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import type { VerifiedSummary } from '../types/data';

interface MethodologyFooterProps {
  summary: VerifiedSummary;
}

export function MethodologyFooter({ summary }: MethodologyFooterProps) {
  const [showTech, setShowTech] = useState(false);

  return (
    <footer
      id="methodology"
      aria-label="Technical Methodology and Offline Integrity"
      className="bg-[#0B0E0C] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="border border-[#252E29] bg-[#131815]">
          <button
            type="button"
            onClick={() => setShowTech((prev) => !prev)}
            aria-expanded={showTech}
            className="flex w-full cursor-pointer items-center justify-between px-6 py-5 text-left transition-colors hover:bg-[#181F1B]"
          >
            <div>
              <div className="font-mono text-xs tracking-wider text-[#F2EFE9] uppercase">
                View Technical Methodology &amp; Metrics
              </div>
              <div className="mt-1 text-sm text-[#9DA39E]">
                Cross-validation protocol, calibration scores, vision pipeline
                &amp; constrained optimization equations
              </div>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#4E8C6E] transition-transform duration-300 ${
                showTech ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {showTech && (
              <motion.div
                key="tech-drawer"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="overflow-hidden border-t border-[#252E29]"
              >
                <div className="grid grid-cols-1 gap-6 bg-[#0B0E0C]/60 p-6 md:grid-cols-2">
                  <div className="space-y-3 border border-[#252E29] bg-[#131815] p-5">
                    <div className="font-mono text-xs text-[#4E8C6E] uppercase">
                      Occupancy Modeling &amp; Zero-Leakage CV
                    </div>
                    <ul className="space-y-2.5 text-sm leading-relaxed text-[#B6BCB7]">
                      <li>
                        • <strong className="text-[#F2EFE9]">Validation:</strong>{' '}
                        <code className="font-mono text-xs text-[#F2EFE9]">
                          GroupKFold(n=5, groups=site_id)
                        </code>{' '}
                        on {summary.dataset.calLabelled.toLocaleString()} CAL
                        observations ({summary.dataset.blindUnlabelled.toLocaleString()}{' '}
                        BLIND unlabelled), zero train/test site overlap.
                      </li>
                      <li>
                        • <strong className="text-[#F2EFE9]">Metrics:</strong>{' '}
                        AUROC{' '}
                        <strong className="font-mono text-[#F2EFE9]">
                          {summary.validation.auroc}
                        </strong>{' '}
                        · Brier Score{' '}
                        <strong className="font-mono text-[#F2EFE9]">
                          {summary.validation.brier}
                        </strong>{' '}
                        · Macro-F1{' '}
                        <strong className="font-mono text-[#F2EFE9]">
                          {summary.validation.macroF1}
                        </strong>
                        .
                      </li>
                      <li>
                        •{' '}
                        <strong className="text-[#F2EFE9]">
                          Observation Weighting:
                        </strong>{' '}
                        <code className="font-mono text-xs text-[#F2EFE9]">
                          valid_survey × effort_frac × env_quality ×
                          modality_suitability
                        </code>
                        ; uncertainty{' '}
                        <code className="font-mono text-xs text-[#F2EFE9]">
                          4p(1−p)·exp(−0.15·total_obs_weight)
                        </code>
                        .
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-3 border border-[#252E29] bg-[#131815] p-5">
                    <div className="font-mono text-xs text-[#C89B3C] uppercase">
                      Camera-Trap Vision &amp; Audit Formula
                    </div>
                    <ul className="space-y-2.5 text-sm leading-relaxed text-[#B6BCB7]">
                      <li>
                        •{' '}
                        <strong className="text-[#F2EFE9]">
                          Camera-Trap Validation:
                        </strong>{' '}
                        {summary.cameraTrapValidation.imagesStreamed} LILA BC
                        images →{' '}
                        <code className="font-mono text-xs text-[#F2EFE9]">
                          {summary.cameraTrapValidation.encoder}
                        </code>{' '}
                        →{' '}
                        <code className="font-mono text-xs text-[#F2EFE9]">
                          {summary.cameraTrapValidation.clustering}
                        </code>{' '}
                        → {summary.cameraTrapValidation.clustersFound} clusters,{' '}
                        {summary.cameraTrapValidation.silhouetteScore}{' '}
                        Silhouette, {summary.cameraTrapValidation.outliers}{' '}
                        outliers,{' '}
                        {summary.cameraTrapValidation.lowQualityFlagged}/
                        {summary.cameraTrapValidation.imagesStreamed} low-quality
                        frame flagged.
                      </li>
                      <li>
                        •{' '}
                        <strong className="text-[#F2EFE9]">
                          Audit Optimization:
                        </strong>{' '}
                        Greedy{' '}
                        <code className="font-mono text-xs text-[#F2EFE9]">
                          value_per_cost
                        </code>{' '}
                        allocation under{' '}
                        <code className="font-mono text-xs text-[#F2EFE9]">
                          budget ≤ {summary.audit.budgetLimit}
                        </code>{' '}
                        and{' '}
                        <code className="font-mono text-xs text-[#F2EFE9]">
                          ≥ {summary.audit.minPerRegion} sites/region
                        </code>{' '}
                        (SOUTH {summary.audit.regions.SOUTH}, NORTH{' '}
                        {summary.audit.regions.NORTH}, CENTRAL{' '}
                        {summary.audit.regions.CENTRAL}).
                      </li>
                      <li>
                        •{' '}
                        <strong className="text-[#F2EFE9]">Trend Rules:</strong>{' '}
                        <code className="font-mono text-xs text-[#F2EFE9]">
                          Δp ≤ −0.25 → GENUINE_LOSS
                        </code>{' '}
                        ({summary.trends.GENUINE_LOSS} at SITE-074),{' '}
                        <code className="font-mono text-xs text-[#F2EFE9]">
                          Δp ≥ +0.25 → GENUINE_GAIN
                        </code>{' '}
                        ({summary.trends.GENUINE_GAIN}),{' '}
                        {summary.trends.STABLE_OR_UNCERTAIN} STABLE_OR_UNCERTAIN.
                      </li>
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-[#252E29] pt-8 font-mono text-xs text-[#8A928C] sm:flex-row sm:items-center">
          <div>
            BEYOND THE CANOPY · OOTY HACKS 2026 (PS2 + MISSION 02: THE GHOST POPULATION)
          </div>
          <div>
            REAL OFFLINE PIPELINE OUTPUTS · ZERO PLACEHOLDER NUMBERS
          </div>
        </div>
      </div>
    </footer>
  );
}
