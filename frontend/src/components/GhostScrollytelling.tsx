import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
    badgeStyle: 'text-[#C77A12]',
    headline:
      'Broken surveys (80 → 190) and heavy rain (0.334 → 0.483) cut raw detections 33.4% → 21.9%',
    explanation:
      'Naive headcounts suggest an ecosystem-wide crash by Wave 3. Field logs show why sensors went silent: broken or zero-minute surveys more than doubled while rain, noise, and foliage obstruction hid wildlife.',
  },
  {
    id: 1,
    label: '2. Adjust for Survey Quality',
    badge: 'Bias-Corrected',
    badgeStyle: 'text-[#16795A]',
    headline:
      'Weighting by effort, weather, and modality suitability raises W3 uncertainty to 0.4762',
    explanation:
      'Each observation is weighted by active recording minutes, weather clarity, unobstructed view, and species-modality suitability. Low Wave 3 evidence quality raises uncertainty instead of declaring false extinctions.',
  },
  {
    id: 2,
    label: '3. True Ecological Verdict',
    badge: 'W0 → W3 Verdict',
    badgeStyle: 'text-[#D9483B]',
    headline:
      '1,185 Stable/Uncertain · 12 Genuine Gains · 3 Genuine Losses — all at SITE-074',
    explanation:
      'Across 1,200 site-species pairs, removing survey bias isolates exactly 3 genuine local losses—all concentrated at SITE-074 in CENTRAL—alongside 12 genuine gains and 1,185 stable or uncertain pairs.',
  },
];

export function GhostScrollytelling({
  waves,
  trends,
  totalPairs,
}: GhostScrollytellingProps) {
  const [activeTab, setActiveTab] = useState(0);
  const current = TABS[activeTab];

  const chartData = waves.map((w) => ({
    wave: w.wave,
    rawDetPct: Number((w.rawDetRate * 100).toFixed(1)),
    occProbPct: Number((w.meanOccProb * 100).toFixed(1)),
    uncertaintyPct: Number((w.meanUncertainty * 100).toFixed(1)),
  }));

  return (
    <section
      aria-label="Why Raw Counts Lie across Waves W0 to W3"
      className="pt-8 pb-6 sm:pt-10"
    >
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-semibold text-[#12261D]">
            Sampling Bias &amp; Ecological Trends (W0 → W3)
          </h1>
          <p className="mt-2 text-[15px] text-[#3B5147]">
            Compare raw detection drops against bias-corrected occupancy and
            uncertainty across survey waves W0–W3.
          </p>
        </div>

        {/* Multi-series Wave Divergence Chart */}
        <div className="rounded-2xl border border-[#DCE5DD] bg-[#FFFFFF] p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#12261D]">
                Wave W0 → W3 Signal Divergence (%)
              </h2>
              <p className="text-xs text-[#5E7368]">
                Wave 3 raw detections drop to 21.9% while sampling uncertainty
                rises to 47.6%
              </p>
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 8, right: 24, left: 0, bottom: 4 }}
              >
                <CartesianGrid stroke="#DCE5DD" strokeDasharray="3 3" />
                <XAxis
                  dataKey="wave"
                  stroke="#5E7368"
                  tick={{ fill: '#12261D', fontSize: 12, fontFamily: 'JetBrains Mono' }}
                />
                <YAxis
                  domain={[0, 80]}
                  stroke="#5E7368"
                  tick={{ fill: '#3B5147', fontSize: 11, fontFamily: 'Inter' }}
                  unit="%"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#F4F7F4',
                    borderColor: '#DCE5DD',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#12261D',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="rawDetPct"
                  name="Raw Detection Rate (%)"
                  stroke="#556B60"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ r: 4, fill: '#556B60' }}
                />
                <Line
                  type="monotone"
                  dataKey="occProbPct"
                  name="Corrected Occupancy (%)"
                  stroke="#16795A"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#16795A' }}
                />
                <Line
                  type="monotone"
                  dataKey="uncertaintyPct"
                  name="Sampling Uncertainty (%)"
                  stroke="#C77A12"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#C77A12' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3-Tab Diagnostic Stepper */}
        <div className="overflow-hidden rounded-2xl border border-[#DCE5DD] bg-[#FFFFFF]">
          <div
            role="tablist"
            aria-label="Bias correction stages"
            className="grid grid-cols-1 border-b border-[#DCE5DD] md:grid-cols-3"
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
                  className={`relative cursor-pointer border-b border-[#DCE5DD] px-6 py-4 text-left transition-colors md:border-r md:border-b-0 md:last:border-r-0 ${
                    isActive
                      ? 'bg-[#F1F5F1] text-[#12261D]'
                      : 'bg-[#FFFFFF] text-[#556B60] hover:bg-[#F1F5F1]/60 hover:text-[#12261D]'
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
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#16795A]"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{tab.label}</span>
                    <span className={`text-xs font-medium ${tab.badgeStyle}`}>
                      {tab.badge}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-6 sm:p-8">
            <div className="mb-6 max-w-4xl">
              <h2 className="text-xl font-semibold text-[#12261D]">
                {current.headline}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#3B5147]">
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
                  transition={{ duration: 0.22 }}
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                  {waves.map((w) => {
                    const rawPct = Math.round(w.rawDetRate * 1000) / 10;
                    return (
                      <div
                        key={w.wave}
                        className="rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] p-5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold text-[#12261D]">
                            WAVE {w.wave}
                          </span>
                          <span className="text-[#5E7368]">
                            {w.surveys.toLocaleString()} surveys
                          </span>
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#3B5147]">Raw detections</span>
                            <span className="font-mono font-semibold text-[#12261D] tabular-nums">
                              {rawPct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full rounded-full bg-[#F1F5F1]">
                            <div
                              style={{ width: `${rawPct}%` }}
                              className="h-full rounded-full bg-[#556B60]"
                            />
                          </div>
                        </div>

                        <div className="mt-4 space-y-1.5 border-t border-[#DCE5DD] pt-3 text-xs text-[#3B5147]">
                          <div className="flex justify-between">
                            <span>Zero/broken surveys</span>
                            <strong className="font-mono text-[#C77A12] tabular-nums">
                              {w.zeroActiveSurveys}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Mean rain</span>
                            <strong className="font-mono text-[#12261D] tabular-nums">
                              {w.meanRain.toFixed(3)}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Mean noise</span>
                            <strong className="font-mono text-[#12261D] tabular-nums">
                              {w.meanNoise.toFixed(3)}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Obstruction</span>
                            <strong className="font-mono text-[#12261D] tabular-nums">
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
                  transition={{ duration: 0.22 }}
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                  {waves.map((w) => {
                    const occPct = Math.round(w.meanOccProb * 1000) / 10;
                    const uncPct = Math.round(w.meanUncertainty * 1000) / 10;
                    return (
                      <div
                        key={w.wave}
                        className="rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] p-5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold text-[#12261D]">
                            WAVE {w.wave}
                          </span>
                          <span className="font-mono text-[#16795A]">
                            Wt {w.meanObsWeight.toFixed(4)}
                          </span>
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#3B5147]">Occupancy</span>
                            <span className="font-mono font-semibold text-[#16795A] tabular-nums">
                              {w.meanOccProb.toFixed(4)}
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full rounded-full bg-[#F1F5F1]">
                            <div
                              style={{ width: `${occPct}%` }}
                              className="h-full rounded-full bg-[#16795A]"
                            />
                          </div>
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#3B5147]">Uncertainty</span>
                            <span className="font-mono font-semibold text-[#C77A12] tabular-nums">
                              {w.meanUncertainty.toFixed(4)}
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full rounded-full bg-[#F1F5F1]">
                            <div
                              style={{ width: `${uncPct}%` }}
                              className="h-full rounded-full bg-[#C77A12]"
                            />
                          </div>
                        </div>

                        <p className="mt-4 border-t border-[#DCE5DD] pt-3 text-xs text-[#3B5147]">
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
                  transition={{ duration: 0.22 }}
                  className="space-y-5"
                >
                  <div className="rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] p-4">
                    <div className="mb-2 flex flex-wrap justify-between gap-2 text-xs text-[#5E7368]">
                      <span>
                        Trend Distribution ({totalPairs.toLocaleString()}{' '}
                        site-species pairs)
                      </span>
                      <span>120 Sites × 10 Species</span>
                    </div>
                    <div className="flex h-4 w-full overflow-hidden rounded-full bg-[#F1F5F1]">
                      <div
                        style={{
                          width: `${(trends.STABLE_OR_UNCERTAIN / totalPairs) * 100}%`,
                        }}
                        className="h-full bg-[#CBD7CE]"
                      />
                      <div
                        style={{
                          width: `${Math.max((trends.GENUINE_GAIN / totalPairs) * 100, 1.8)}%`,
                        }}
                        className="h-full bg-[#16795A]"
                      />
                      <div
                        style={{
                          width: `${Math.max((trends.GENUINE_LOSS / totalPairs) * 100, 1.2)}%`,
                        }}
                        className="h-full bg-[#D9483B]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] p-5">
                      <div className="font-mono text-xs text-[#556B60]">
                        STABLE_OR_UNCERTAIN
                      </div>
                      <div className="font-display mt-2 text-3xl font-semibold text-[#12261D] tabular-nums">
                        {trends.STABLE_OR_UNCERTAIN.toLocaleString()}
                      </div>
                      <p className="mt-2 text-sm text-[#3B5147]">
                        98.75% of pairs show no verified decline after bias
                        correction.
                      </p>
                    </div>

                    <div className="rounded-lg border border-[#16795A]/40 bg-[#16795A]/10 p-5">
                      <div className="font-mono text-xs text-[#16795A]">
                        GENUINE_GAIN
                      </div>
                      <div className="font-display mt-2 text-3xl font-semibold text-[#16795A] tabular-nums">
                        {trends.GENUINE_GAIN}
                      </div>
                      <p className="mt-2 text-sm text-[#3B5147]">
                        Confirmed occupancy recovery (Δp ≥ +0.25) across 5 sites.
                      </p>
                    </div>

                    <div className="rounded-lg border border-[#D9483B]/50 bg-[#D9483B]/10 p-5">
                      <div className="font-mono text-xs text-[#D9483B]">
                        GENUINE_LOSS
                      </div>
                      <div className="font-display mt-2 text-3xl font-semibold text-[#D9483B] tabular-nums">
                        {trends.GENUINE_LOSS}
                      </div>
                      <p className="mt-2 text-sm text-[#12261D]">
                        All 3 genuine losses occur at{' '}
                        <strong className="font-mono">SITE-074</strong>{' '}
                        (CENTRAL): SP06, SP08, SP09.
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
