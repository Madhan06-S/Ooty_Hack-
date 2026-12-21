import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { VerifiedSummary, WaveDiagnostic } from '../types/data';

interface GhostScrollytellingProps {
  waves: WaveDiagnostic[];
  trends: VerifiedSummary['trends'];
  totalPairs: number;
}

const TABS = [
  {
    id: 0,
    label: '1. Raw Sensor Counts Drop',
    badge: 'False Alarm',
    badgeColor: 'text-[#C89B3C]',
    headline: 'Broken surveys (80 → 190) and rain (0.334 → 0.483) cut raw detections 33.4% → 21.9%',
    explanation:
      'If you only look at raw sensor detections, wildlife appears to collapse by Wave 3. In reality, broken or zero-minute surveys jumped from 80 in W0 to 190 in W3 while rain (0.334 → 0.483), noise (0.331 → 0.408), and foliage obstruction (0.403 → 0.419) blinded both microphones and cameras.',
  },
  {
    id: 1,
    label: '2. Adjust for Survey Quality',
    badge: 'Bias-Corrected',
    badgeColor: 'text-[#4E8C6E]',
    headline: 'Weighting by active_minutes, weather, and species suitability raises W3 uncertainty to 0.4762',
    explanation:
      'Every observation is weighted by active recording minutes, rain, noise, obstruction, and whether audio or camera suits that species. Because Wave 3 evidence quality falls (1.4434 → 0.6094), uncertainty rises to 0.4762 instead of falsely declaring missing wildlife extinct.',
  },
  {
    id: 2,
    label: '3. True Ecological Verdict',
    badge: 'Verified W0 → W3',
    badgeColor: 'text-[#C84B31]',
    headline: '1,185 Stable/Uncertain · 12 Genuine Gains · 3 Genuine Losses — all at SITE-074',
    explanation:
      'Across all 1,200 site-and-species pairs, separating poor survey quality from true ecological decline leaves 1,185 stable or uncertain pairs, 12 genuine gains, and exactly 3 genuine losses—all concentrated at SITE-074 in CENTRAL.',
  },
];

export function GhostScrollytelling({
  waves,
  trends,
  totalPairs,
}: GhostScrollytellingProps) {
  const [activeTab, setActiveTab] = useState(0);
  const current = TABS[activeTab];

  return (
    <section
      id="step-3"
      aria-label="Step 3: Why Raw Counts Lie across Waves W0 to W3"
      className="scroll-mt-20 border-b border-[#252E29] bg-[#0B0E0C] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-3xl">
          <span className="font-mono text-xs tracking-[0.16em] text-[#C89B3C] uppercase">
            Step 3 of 6 // Why Raw Counts Lie (W0 → W3)
          </span>
          <h2 className="font-editorial mt-2 text-3xl font-normal text-[#F2EFE9] sm:text-4xl">
            How sampling bias creates “ghost” declines—and how we isolate real losses
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#B6BCB7] sm:text-base">
            Switch between the three stages below to inspect how survey quality
            degrades between W0 and W3 and how weighted occupancy resolves the
            true ecological verdict.
          </p>
        </div>

        {/* Crisp 3-Tab Horizontal Stepper */}
        <div className="border border-[#252E29] bg-[#131815]">
          <div
            role="tablist"
            aria-label="Bias correction stages"
            className="grid grid-cols-1 border-b border-[#252E29] md:grid-cols-3"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative cursor-pointer border-b border-[#252E29] px-6 py-4 text-left transition-colors md:border-r md:border-b-0 md:last:border-r-0 ${
                    isActive
                      ? 'bg-[#181F1B] text-[#F2EFE9]'
                      : 'bg-[#131815] text-[#9DA39E] hover:bg-[#181F1B]/60 hover:text-[#F2EFE9]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="step3-tab-indicator"
                      transition={{
                        type: 'spring',
                        stiffness: 340,
                        damping: 32,
                      }}
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#4E8C6E]"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium">
                      {tab.label}
                    </span>
                    <span className={`font-mono text-[11px] ${tab.badgeColor}`}>
                      {tab.badge}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-6 sm:p-8">
            <div className="mb-8 max-w-4xl">
              <h3 className="font-editorial text-2xl text-[#F2EFE9]">
                {current.headline}
              </h3>
              <p className="mt-3 text-[15px] leading-relaxed text-[#B6BCB7]">
                {current.explanation}
              </p>
            </div>

            <AnimatePresence mode="wait">
              {activeTab === 0 && (
                <motion.div
                  key="tab-raw"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                  {waves.map((w, i) => {
                    const rawPct = Math.round(w.rawDetRate * 1000) / 10;
                    return (
                      <div
                        key={w.wave}
                        className="border border-[#252E29] bg-[#0B0E0C] p-5"
                      >
                        <div className="flex items-center justify-between font-mono text-xs">
                          <span className="font-semibold text-[#F2EFE9]">
                            WAVE {w.wave}
                          </span>
                          <span className="text-[#9DA39E]">
                            {w.surveys.toLocaleString()} surveys
                          </span>
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between font-mono text-xs">
                            <span className="text-[#9DA39E]">Raw detections</span>
                            <span className="font-semibold text-[#F2EFE9] tabular-nums">
                              {rawPct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="mt-2 h-2.5 w-full bg-[#181F1B]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${rawPct}%` }}
                              transition={{ duration: 0.5, delay: i * 0.06 }}
                              className="h-full bg-[#9DA39E]"
                            />
                          </div>
                        </div>

                        <div className="mt-5 space-y-2 border-t border-[#252E29] pt-4 text-sm text-[#B6BCB7]">
                          <div className="flex justify-between">
                            <span>Zero/broken surveys</span>
                            <strong className="font-mono text-[#C89B3C] tabular-nums">
                              {w.zeroActiveSurveys}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Mean rain index</span>
                            <strong className="font-mono text-[#F2EFE9] tabular-nums">
                              {w.meanRain.toFixed(3)}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Mean noise index</span>
                            <strong className="font-mono text-[#F2EFE9] tabular-nums">
                              {w.meanNoise.toFixed(3)}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Obstruction index</span>
                            <strong className="font-mono text-[#F2EFE9] tabular-nums">
                              {w.meanObstruction.toFixed(3)}
                            </strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </motion.div>
              )}

              {activeTab === 1 && (
                <motion.div
                  key="tab-weighted"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                  {waves.map((w, i) => {
                    const occPct = Math.round(w.meanOccProb * 1000) / 10;
                    const uncPct = Math.round(w.meanUncertainty * 1000) / 10;
                    return (
                      <div
                        key={w.wave}
                        className="border border-[#252E29] bg-[#0B0E0C] p-5"
                      >
                        <div className="flex items-center justify-between font-mono text-xs">
                          <span className="font-semibold text-[#F2EFE9]">
                            WAVE {w.wave}
                          </span>
                          <span className="text-[#4E8C6E]">
                            Wt: {w.meanObsWeight.toFixed(4)}
                          </span>
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between font-mono text-xs">
                            <span className="text-[#9DA39E]">Occupancy prob</span>
                            <span className="font-semibold text-[#4E8C6E] tabular-nums">
                              {w.meanOccProb.toFixed(4)}
                            </span>
                          </div>
                          <div className="mt-2 h-2.5 w-full bg-[#181F1B]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${occPct}%` }}
                              transition={{ duration: 0.5, delay: i * 0.06 }}
                              className="h-full bg-[#4E8C6E]"
                            />
                          </div>
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between font-mono text-xs">
                            <span className="text-[#9DA39E]">Uncertainty</span>
                            <span className="font-semibold text-[#C89B3C] tabular-nums">
                              {w.meanUncertainty.toFixed(4)}
                            </span>
                          </div>
                          <div className="mt-2 h-2.5 w-full bg-[#181F1B]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${uncPct}%` }}
                              transition={{
                                duration: 0.5,
                                delay: i * 0.06 + 0.05,
                              }}
                              className="h-full bg-[#C89B3C]"
                            />
                          </div>
                        </div>

                        <p className="mt-4 border-t border-[#252E29] pt-3 text-sm text-[#B6BCB7]">
                          {w.wave === 'W3'
                            ? 'Low weight (0.6094) flags high uncertainty (0.4762).'
                            : 'Weighted by valid effort, weather, & modality.'}
                        </p>
                      </div>
                    );
                  })}
                </motion.div>
              )}

              {activeTab === 2 && (
                <motion.div
                  key="tab-verdict"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className="space-y-6"
                >
                  <div className="border border-[#252E29] bg-[#0B0E0C] p-5">
                    <div className="mb-2 flex flex-wrap justify-between gap-2 font-mono text-xs text-[#9DA39E]">
                      <span>
                        ECOLOGICAL TREND DISTRIBUTION (W0 → W3 ACROSS{' '}
                        {totalPairs.toLocaleString()} SITE × SPECIES PAIRS)
                      </span>
                      <span>120 SITES × 10 SPECIES</span>
                    </div>
                    <div className="flex h-6 w-full overflow-hidden border border-[#252E29]">
                      <div
                        style={{
                          width: `${(trends.STABLE_OR_UNCERTAIN / totalPairs) * 100}%`,
                        }}
                        className="h-full bg-[#252E29]"
                      />
                      <div
                        style={{
                          width: `${Math.max((trends.GENUINE_GAIN / totalPairs) * 100, 1.8)}%`,
                        }}
                        className="h-full bg-[#4E8C6E]"
                      />
                      <div
                        style={{
                          width: `${Math.max((trends.GENUINE_LOSS / totalPairs) * 100, 1.2)}%`,
                        }}
                        className="h-full bg-[#C84B31]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="border border-[#252E29] bg-[#0B0E0C] p-6">
                      <div className="font-mono text-xs text-[#9DA39E]">
                        STABLE_OR_UNCERTAIN
                      </div>
                      <div className="font-editorial mt-2 text-4xl text-[#F2EFE9] tabular-nums">
                        {trends.STABLE_OR_UNCERTAIN.toLocaleString()}
                      </div>
                      <p className="mt-3 text-[15px] leading-relaxed text-[#B6BCB7]">
                        98.75% of pairs show no verified species decline once
                        missing survey effort is accounted for.
                      </p>
                    </div>

                    <div className="border border-[#4E8C6E]/45 bg-[#4E8C6E]/5 p-6">
                      <div className="font-mono text-xs text-[#4E8C6E]">
                        GENUINE_GAIN
                      </div>
                      <div className="font-editorial mt-2 text-4xl text-[#4E8C6E] tabular-nums">
                        {trends.GENUINE_GAIN}
                      </div>
                      <p className="mt-3 text-[15px] leading-relaxed text-[#B6BCB7]">
                        Verified occupancy recovery (Δp ≥ +0.25) across 5 forest
                        sites in SOUTH, NORTH, and CENTRAL.
                      </p>
                    </div>

                    <div className="border border-[#C84B31]/65 bg-[#C84B31]/10 p-6">
                      <div className="font-mono text-xs text-[#C84B31]">
                        GENUINE_LOSS
                      </div>
                      <div className="font-editorial mt-2 text-4xl text-[#C84B31] tabular-nums">
                        {trends.GENUINE_LOSS}
                      </div>
                      <p className="mt-3 text-[15px] leading-relaxed text-[#F2EFE9]">
                        All 3 genuine local losses occur at{' '}
                        <strong className="font-mono">SITE-074</strong>{' '}
                        (CENTRAL): SP06, SP08, and SP09.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
