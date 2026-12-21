import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { VerifiedSummary, WaveDiagnostic } from '../types/data';

interface GhostScrollytellingProps {
  waves: WaveDiagnostic[];
  trends: VerifiedSummary['trends'];
  totalPairs: number;
}

const STEPS = [
  {
    id: 0,
    code: 'STEP 01 // THE FALSE ALARM',
    title: 'When silent sensors look like extinction',
    body: 'At first glance, wildlife detections drop sharply from 33.4% in Wave 0 to 21.9% in Wave 3. A simple headcount would panic. But checking the field logs reveals why sensors went quiet: broken or zero-minute surveys jumped from 80 to 190, while heavy rain (0.334 → 0.483), background noise (0.331 → 0.408), and foliage blocking cameras (0.403 → 0.419) hid animals that were still there.',
    calloutLabel: 'Why Raw Counts Mislead',
    calloutText:
      'A broken microphone, heavy rain, or using a camera for a tiny canopy bird produces a zero—even when the animal never left.',
  },
  {
    id: 1,
    code: 'STEP 02 // WEIGHTING THE EVIDENCE',
    title: 'Trust clear surveys, flag uncertain ones',
    body: 'We score every survey by how reliable its conditions were: active recording minutes, weather clarity, unobstructed view, and whether audio or camera fits that species. When survey quality drops in Wave 3 (evidence weight falls from 1.44 to 0.61), our system raises an uncertainty flag (0.39 → 0.48) instead of falsely declaring a species gone.',
    calloutLabel: 'How It Protects Against Ghost Drops',
    calloutText:
      'Silence during a storm is marked as "Uncertain—needs a check," never as "Confirmed extinction."',
  },
  {
    id: 2,
    code: 'STEP 03 // THE REAL VERDICT (W0 → W3)',
    title: 'Separating missing data from real wildlife loss',
    body: 'Once survey bias is removed across all 1,200 site-and-species pairs, the false alarm disappears: 1,185 pairs are stable or uncertain, 12 show genuine recovery, and only 3 show a genuine local loss. Every single one of those 3 real losses happens in one place: SITE-074 in the CENTRAL region.',
    calloutLabel: 'The Bottom Line (1,200 Pairs)',
    calloutText:
      '1,185 Stable or Uncertain · 12 Genuine Gains · 3 Genuine Losses (all 3 at SITE-074: SP06, SP08, SP09).',
  },
];

export function GhostScrollytelling({
  waves,
  trends,
  totalPairs,
}: GhostScrollytellingProps) {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section
      id="ghost-problem"
      className="border-b border-[#252E29] bg-[#0B0E0C] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 max-w-3xl">
          <span className="font-mono text-xs tracking-[0.16em] text-[#C89B3C] uppercase">
            02 // The Ghost Population Problem
          </span>
          <h2 className="font-editorial mt-3 text-3xl font-normal text-[#F2EFE9] sm:text-5xl">
            Why raw counts lie—and how we uncover real declines
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#9DA39E]">
            Scroll through the three steps below. As you read, the chart on the
            right shifts from misleading raw detections to weather-corrected
            probabilities and our final verdict.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Narrative Column */}
          <div className="space-y-8 lg:col-span-5">
            {STEPS.map((step) => {
              const isActive = activeStep === step.id;
              return (
                <motion.div
                  key={step.id}
                  onViewportEnter={() => setActiveStep(step.id)}
                  viewport={{ amount: 0.55 }}
                  onClick={() => setActiveStep(step.id)}
                  className={`cursor-pointer border p-6 transition-colors duration-300 lg:min-h-[340px] ${
                    isActive
                      ? 'border-[#4E8C6E] bg-[#131815]'
                      : 'border-[#252E29] bg-[#131815]/40 opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono text-[11px] tracking-wider uppercase ${
                        step.id === 0
                          ? 'text-[#C89B3C]'
                          : step.id === 1
                            ? 'text-[#4E8C6E]'
                            : 'text-[#C84B31]'
                      }`}
                    >
                      {step.code}
                    </span>
                    <span className="font-mono text-[11px] text-[#6C746E]">
                      {isActive ? 'ACTIVE' : 'CLICK OR SCROLL'}
                    </span>
                  </div>

                  <h3 className="font-editorial mt-3 text-2xl font-normal text-[#F2EFE9]">
                    {step.title}
                  </h3>
                  <p className="mt-4 text-sm leading-relaxed text-[#9DA39E]">
                    {step.body}
                  </p>

                  <div className="mt-6 border-t border-[#252E29] pt-4">
                    <div className="font-mono text-[10px] tracking-widest text-[#6C746E] uppercase">
                      {step.calloutLabel}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#F2EFE9]/90">
                      {step.calloutText}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Right Sticky Morphing Visualization */}
          <div className="lg:col-span-7">
            <div className="lg:sticky lg:top-24">
              <div className="border border-[#252E29] bg-[#131815] p-6 sm:p-8">
                {/* Step Selector Tabs with layoutId */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#252E29] pb-4">
                  <div className="flex gap-1.5">
                    {['Raw Counts', 'Adjusted Odds', 'Final Verdict'].map(
                      (label, idx) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setActiveStep(idx)}
                          className={`relative px-3 py-1.5 font-mono text-[11px] transition-colors ${
                            activeStep === idx
                              ? 'text-[#F2EFE9]'
                              : 'text-[#6C746E] hover:text-[#9DA39E]'
                          }`}
                        >
                          {activeStep === idx && (
                            <motion.span
                              layoutId="scrolly-viz-tab"
                              transition={{
                                type: 'spring',
                                stiffness: 320,
                                damping: 32,
                              }}
                              className="absolute inset-0 border border-[#4E8C6E]/60 bg-[#181F1B]"
                            />
                          )}
                          <span className="relative z-10">{label}</span>
                        </button>
                      )
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-[#6C746E]">
                    WAVES W0 → W3
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  {activeStep === 0 && (
                    <motion.div
                      key="viz-raw"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                    >
                      <div className="mb-4 flex items-baseline justify-between">
                        <h4 className="font-editorial text-xl text-[#F2EFE9]">
                          Raw Detections Drop as Weather &amp; Sensor Faults Rise
                        </h4>
                        <span className="font-mono text-xs text-[#C89B3C]">
                          False Alarm
                        </span>
                      </div>

                      <div className="space-y-5">
                        {waves.map((w, i) => {
                          const rawPct = Math.round(w.rawDetRate * 1000) / 10;
                          const zeroPct =
                            Math.round((w.zeroActiveSurveys / w.surveys) * 1000) /
                            10;
                          return (
                            <div
                              key={w.wave}
                              className="border border-[#252E29] bg-[#0B0E0C]/70 p-4"
                            >
                              <div className="mb-2 flex items-center justify-between font-mono text-xs">
                                <span className="text-[#F2EFE9]">
                                  WAVE {w.wave}{' '}
                                  <span className="text-[#6C746E]">
                                    ({w.surveys} surveys)
                                  </span>
                                </span>
                                <span className="text-[#C89B3C] tabular-nums">
                                  Detected: {rawPct.toFixed(1)}% · Broken:{' '}
                                  {w.zeroActiveSurveys} ({zeroPct.toFixed(1)}%)
                                </span>
                              </div>

                              <div className="h-2.5 w-full bg-[#181F1B]">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${rawPct}%` }}
                                  transition={{
                                    duration: 0.6,
                                    delay: i * 0.08,
                                    ease: 'easeOut',
                                  }}
                                  className="h-full bg-[#9DA39E]"
                                />
                              </div>

                              <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[11px] text-[#9DA39E]">
                                <div>
                                  Rain:{' '}
                                  <span className="text-[#C89B3C]">
                                    {w.meanRain.toFixed(3)}
                                  </span>
                                </div>
                                <div>
                                  Noise:{' '}
                                  <span className="text-[#C89B3C]">
                                    {w.meanNoise.toFixed(3)}
                                  </span>
                                </div>
                                <div>
                                  Blocked view:{' '}
                                  <span className="text-[#C89B3C]">
                                    {w.meanObstruction.toFixed(3)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <p className="mt-5 text-xs leading-relaxed text-[#9DA39E]">
                        In Wave 3, raw detections fall to 21.9% right as broken
                        surveys jump to 190 and rain hits 0.483.
                      </p>
                    </motion.div>
                  )}

                  {activeStep === 1 && (
                    <motion.div
                      key="viz-weighted"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                    >
                      <div className="mb-4 flex items-baseline justify-between">
                        <h4 className="font-editorial text-xl text-[#F2EFE9]">
                          True Presence Odds vs. Survey Uncertainty
                        </h4>
                        <span className="font-mono text-xs text-[#4E8C6E]">
                          Bias-Corrected
                        </span>
                      </div>

                      <div className="space-y-5">
                        {waves.map((w, i) => {
                          const occPct = Math.round(w.meanOccProb * 1000) / 10;
                          const uncPct =
                            Math.round(w.meanUncertainty * 1000) / 10;
                          const weightWidth = Math.min(
                            (w.meanObsWeight / 2.2) * 100,
                            100
                          );
                          return (
                            <div
                              key={w.wave}
                              className="border border-[#252E29] bg-[#0B0E0C]/70 p-4"
                            >
                              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                                <span className="text-[#F2EFE9]">
                                  WAVE {w.wave}
                                </span>
                                <div className="flex gap-4 tabular-nums">
                                  <span className="text-[#4E8C6E]">
                                    Presence Odds: {w.meanOccProb.toFixed(4)}
                                  </span>
                                  <span className="text-[#C89B3C]">
                                    Uncertainty: {w.meanUncertainty.toFixed(4)}
                                  </span>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <div>
                                  <div className="mb-1 flex justify-between font-mono text-[10px] text-[#6C746E]">
                                    <span>ESTIMATED PRESENCE</span>
                                    <span>{occPct.toFixed(1)}%</span>
                                  </div>
                                  <div className="h-2.5 bg-[#181F1B]">
                                    <motion.div
                                      initial={{ width: 0 }}
                                      animate={{ width: `${occPct}%` }}
                                      transition={{
                                        duration: 0.6,
                                        delay: i * 0.08,
                                      }}
                                      className="h-full bg-[#4E8C6E]"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <div className="mb-1 flex justify-between font-mono text-[10px] text-[#6C746E]">
                                    <span>DATA UNCERTAINTY</span>
                                    <span>{uncPct.toFixed(1)}%</span>
                                  </div>
                                  <div className="h-2.5 bg-[#181F1B]">
                                    <motion.div
                                      initial={{ width: 0 }}
                                      animate={{ width: `${uncPct}%` }}
                                      transition={{
                                        duration: 0.6,
                                        delay: i * 0.08 + 0.05,
                                      }}
                                      className="h-full bg-[#C89B3C]"
                                    />
                                  </div>
                                </div>
                              </div>

                              <div className="mt-3 flex items-center gap-3 font-mono text-[11px] text-[#9DA39E]">
                                <span className="shrink-0">
                                  Evidence Quality: {w.meanObsWeight.toFixed(4)}
                                </span>
                                <div className="h-1 flex-1 bg-[#181F1B]">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${weightWidth}%` }}
                                    transition={{ duration: 0.5, delay: i * 0.08 }}
                                    className="h-full bg-[#F2EFE9]/60"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <p className="mt-5 text-xs leading-relaxed text-[#9DA39E]">
                        When Wave 3 evidence quality drops to 0.6094,
                        uncertainty climbs to 0.4762—flagging weak data instead
                        of faking an extinction.
                      </p>
                    </motion.div>
                  )}

                  {activeStep === 2 && (
                    <motion.div
                      key="viz-trends"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                    >
                      <div className="mb-4 flex items-baseline justify-between">
                        <h4 className="font-editorial text-xl text-[#F2EFE9]">
                          Final W0 → W3 Verdict ({totalPairs.toLocaleString()} site-species pairs)
                        </h4>
                        <span className="font-mono text-xs text-[#C84B31]">
                          3 Real Losses
                        </span>
                      </div>

                      <div className="mb-6 border border-[#252E29] bg-[#0B0E0C] p-4">
                        <div className="mb-2 flex justify-between font-mono text-[11px] text-[#6C746E]">
                          <span>BREAKDOWN OF ALL 1,200 PAIRS</span>
                          <span>120 SITES × 10 SPECIES</span>
                        </div>
                        <div className="flex h-6 w-full overflow-hidden border border-[#252E29]">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{
                              width: `${(trends.STABLE_OR_UNCERTAIN / totalPairs) * 100}%`,
                            }}
                            transition={{ duration: 0.7, ease: 'easeOut' }}
                            className="h-full bg-[#252E29]"
                            title={`STABLE_OR_UNCERTAIN: ${trends.STABLE_OR_UNCERTAIN}`}
                          />
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{
                              width: `${Math.max((trends.GENUINE_GAIN / totalPairs) * 100, 1.8)}%`,
                            }}
                            transition={{ duration: 0.7, delay: 0.1 }}
                            className="h-full bg-[#4E8C6E]"
                            title={`GENUINE_GAIN: ${trends.GENUINE_GAIN}`}
                          />
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{
                              width: `${Math.max((trends.GENUINE_LOSS / totalPairs) * 100, 1.2)}%`,
                            }}
                            transition={{ duration: 0.7, delay: 0.2 }}
                            className="h-full bg-[#C84B31]"
                            title={`GENUINE_LOSS: ${trends.GENUINE_LOSS}`}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="border border-[#252E29] bg-[#0B0E0C]/80 p-5">
                          <div className="font-mono text-[11px] text-[#9DA39E]">
                            STABLE_OR_UNCERTAIN
                          </div>
                          <div className="font-editorial mt-2 text-4xl text-[#F2EFE9] tabular-nums">
                            {trends.STABLE_OR_UNCERTAIN.toLocaleString()}
                          </div>
                          <div className="mt-2 text-xs text-[#6C746E]">
                            98.75% of pairs · no confirmed decline
                          </div>
                        </div>

                        <div className="border border-[#4E8C6E]/45 bg-[#4E8C6E]/5 p-5">
                          <div className="font-mono text-[11px] text-[#4E8C6E]">
                            GENUINE_GAIN
                          </div>
                          <div className="font-editorial mt-2 text-4xl text-[#4E8C6E] tabular-nums">
                            {trends.GENUINE_GAIN}
                          </div>
                          <div className="mt-2 text-xs text-[#9DA39E]">
                            Real recovery across 5 forest sites
                          </div>
                        </div>

                        <div className="border border-[#C84B31]/60 bg-[#C84B31]/10 p-5">
                          <div className="font-mono text-[11px] text-[#C84B31]">
                            GENUINE_LOSS
                          </div>
                          <div className="font-editorial mt-2 text-4xl text-[#C84B31] tabular-nums">
                            {trends.GENUINE_LOSS}
                          </div>
                          <div className="mt-2 text-xs text-[#F2EFE9]">
                            All 3 concentrated at SITE-074 (SP06, SP08, SP09)
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-[#252E29] pt-4">
                        <a
                          href="#site-074"
                          className="inline-flex items-center gap-2 font-mono text-xs text-[#C84B31] underline-offset-4 hover:underline"
                        >
                          See what is happening at SITE-074 →
                        </a>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
