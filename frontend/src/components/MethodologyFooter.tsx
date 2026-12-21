import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import type { VerifiedSummary } from '../types/data';

interface MethodologyFooterProps {
  summary: VerifiedSummary;
}

export function MethodologyFooter({ summary }: MethodologyFooterProps) {
  const [showTech, setShowTech] = useState(false);

  const columns = [
    {
      step: 'STAGE 01',
      title: 'Clean the Data',
      copy: 'We combined 120 forest sites, 10 species, and 4 survey rounds into one clean timeline. Broken or zero-minute surveys are set aside so they are never mistaken for missing wildlife.',
      chip: `${summary.dataset.totalObservations.toLocaleString()} records checked`,
    },
    {
      step: 'STAGE 02',
      title: 'Correct for Blind Spots',
      copy: 'Noisy rain, blocked cameras, and short surveys hide animals. Our model adjusts for survey conditions on known sites to estimate where species truly live.',
      chip: `${(summary.validation.auroc * 100).toFixed(1)}% accuracy (AUROC)`,
    },
    {
      step: 'STAGE 03',
      title: 'Verify with Real Photos',
      copy: 'We tested our vision system on 200 real LILA BC camera-trap photos to group animals automatically and flag blurry or dark frames.',
      chip: `${summary.cameraTrapValidation.clustersFound} clusters · ${summary.cameraTrapValidation.outliers} outliers`,
    },
    {
      step: 'STAGE 04',
      title: 'Pick the Best Sites to Visit',
      copy: `With a strict budget of ${summary.audit.budgetLimit} units, our planner picks ${summary.audit.sitesSelected} high-impact sites—at least 2 in every region—putting SITE-074 first because of 3 real species losses.`,
      chip: `${summary.audit.budgetUsed} / ${summary.audit.budgetLimit} budget used`,
    },
  ];

  return (
    <footer id="methodology" className="bg-[#0B0E0C] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <span className="font-mono text-xs tracking-[0.16em] text-[#6C746E] uppercase">
            06 // How It Works End-to-End
          </span>
          <h2 className="font-editorial mt-2 text-2xl font-normal text-[#F2EFE9] sm:text-3xl">
            Four clear steps from noisy field logs to ranger action
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-px border border-[#252E29] bg-[#252E29] sm:grid-cols-2 lg:grid-cols-4">
          {columns.map((col) => (
            <div
              key={col.step}
              className="flex flex-col justify-between bg-[#131815] p-6"
            >
              <div>
                <div className="font-mono text-[11px] tracking-widest text-[#4E8C6E]">
                  {col.step}
                </div>
                <h3 className="font-editorial mt-2 text-xl text-[#F2EFE9]">
                  {col.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#9DA39E]">
                  {col.copy}
                </p>
              </div>
              <div className="mt-6 border-t border-[#252E29] pt-4">
                <span className="inline-block border border-[#4E8C6E]/40 bg-[#4E8C6E]/10 px-2.5 py-1 font-mono text-[11px] text-[#F2EFE9]">
                  {col.chip}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Collapsible Technical Methodology & Metrics Drawer */}
        <div className="mt-6 border border-[#252E29] bg-[#131815]">
          <button
            type="button"
            onClick={() => setShowTech((prev) => !prev)}
            aria-expanded={showTech}
            className="flex w-full cursor-pointer items-center justify-between px-6 py-4 text-left transition-colors hover:bg-[#181F1B]"
          >
            <div>
              <div className="font-mono text-xs tracking-wider text-[#F2EFE9] uppercase">
                View Technical Methodology &amp; Metrics
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#6C746E]">
                Cross-validation protocol, calibration scores, vision pipeline
                &amp; optimization formulas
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
                    <div className="font-mono text-[11px] text-[#4E8C6E] uppercase">
                      Occupancy Modeling &amp; Zero-Leakage CV
                    </div>
                    <ul className="space-y-2 font-mono text-xs leading-relaxed text-[#9DA39E]">
                      <li>
                        • <span className="text-[#F2EFE9]">Validation:</span>{' '}
                        <code className="text-[#F2EFE9]">
                          GroupKFold(n=5, groups=site_id)
                        </code>{' '}
                        on {summary.dataset.calLabelled.toLocaleString()} CAL
                        observations ({summary.dataset.blindUnlabelled.toLocaleString()}{' '}
                        BLIND unlabelled), zero train/test site overlap.
                      </li>
                      <li>
                        • <span className="text-[#F2EFE9]">Metrics:</span> AUROC{' '}
                        <strong className="text-[#F2EFE9]">
                          {summary.validation.auroc}
                        </strong>{' '}
                        · Brier Score{' '}
                        <strong className="text-[#F2EFE9]">
                          {summary.validation.brier}
                        </strong>{' '}
                        · Macro-F1{' '}
                        <strong className="text-[#F2EFE9]">
                          {summary.validation.macroF1}
                        </strong>
                        .
                      </li>
                      <li>
                        •{' '}
                        <span className="text-[#F2EFE9]">
                          Observation Weighting:
                        </span>{' '}
                        <code className="text-[#F2EFE9]">
                          valid_survey × effort_frac × env_quality ×
                          modality_suitability
                        </code>
                        ; uncertainty{' '}
                        <code className="text-[#F2EFE9]">
                          4p(1−p)·exp(−0.15·total_obs_weight)
                        </code>
                        .
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-3 border border-[#252E29] bg-[#131815] p-5">
                    <div className="font-mono text-[11px] text-[#C89B3C] uppercase">
                      Camera-Trap Vision &amp; Audit Formula
                    </div>
                    <ul className="space-y-2 font-mono text-xs leading-relaxed text-[#9DA39E]">
                      <li>
                        •{' '}
                        <span className="text-[#F2EFE9]">
                          Camera-Trap Validation:
                        </span>{' '}
                        {summary.cameraTrapValidation.imagesStreamed} LILA BC
                        images →{' '}
                        <code className="text-[#F2EFE9]">
                          {summary.cameraTrapValidation.encoder}
                        </code>{' '}
                        →{' '}
                        <code className="text-[#F2EFE9]">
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
                        <span className="text-[#F2EFE9]">
                          Audit Optimization:
                        </span>{' '}
                        Greedy{' '}
                        <code className="text-[#F2EFE9]">value_per_cost</code>{' '}
                        allocation under{' '}
                        <code className="text-[#F2EFE9]">
                          budget ≤ {summary.audit.budgetLimit}
                        </code>{' '}
                        and{' '}
                        <code className="text-[#F2EFE9]">
                          ≥ {summary.audit.minPerRegion} sites/region
                        </code>{' '}
                        (SOUTH {summary.audit.regions.SOUTH}, NORTH{' '}
                        {summary.audit.regions.NORTH}, CENTRAL{' '}
                        {summary.audit.regions.CENTRAL}).
                      </li>
                      <li>
                        • <span className="text-[#F2EFE9]">Trend Rules:</span>{' '}
                        <code className="text-[#F2EFE9]">
                          Δp ≤ −0.25 → GENUINE_LOSS
                        </code>{' '}
                        ({summary.trends.GENUINE_LOSS} at SITE-074),{' '}
                        <code className="text-[#F2EFE9]">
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

        <div className="mt-12 flex flex-col justify-between gap-4 border-t border-[#252E29] pt-8 font-mono text-xs text-[#6C746E] sm:flex-row sm:items-center">
          <div>
            BEYOND THE CANOPY · OOTY HACKS 2026 (MISSION 02: THE GHOST POPULATION)
          </div>
          <div>VERIFIED OFFLINE RESULTS · ZERO SYNTHETIC PLACEHOLDERS</div>
        </div>
      </div>
    </footer>
  );
}
