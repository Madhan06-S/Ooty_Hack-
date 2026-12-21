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
    badgeStyle: 'text-[#D99B38]',
    headline:
      'Broken surveys (80 → 190) and heavy rain (0.334 → 0.483) cut raw detections 33.4% → 21.9%',
    explanation:
      'Naive headcounts suggest an ecosystem-wide crash by Wave 3. Field logs show why sensors went silent: broken or zero-minute surveys more than doubled while rain, noise, and foliage obstruction hid wildlife.',
  },
  {
    id: 1,
    label: '2. Adjust for Survey Quality',
    badge: 'Bias-Corrected',
    badgeStyle: 'text-[#2EA073]',
    headline:
      'Weighting by effort, weather, and modality suitability raises W3 uncertainty to 0.4762',
    explanation:
      'Each observation is weighted by active recording minutes, weather clarity, unobstructed view, and species-modality suitability. Low Wave 3 evidence quality raises uncertainty instead of declaring false extinctions.',
  },
  {
    id: 2,
    label: '3. True Ecological Verdict',
    badge: 'W0 → W3 Verdict',
    badgeStyle: 'text-[#E05A47]',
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
          <h1 className="font-display text-3xl font-semibold text-[#F3F5F7]">
            Sampling Bias &amp; Ecological Trends (W0 → W3)
          </h1>
          <p className="mt-2 text-[15px] text-[#B0BAC5]">
            Compare raw detection drops against bias-corrected occupancy and
            uncertainty across survey waves W0–W3.
          </p>
        </div>

        {/* Multi-series Wave Divergence Chart */}
        <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#F3F5F7]">
                Wave W0 → W3 Signal Divergence (%)
              </h2>
              <p className="text-xs text-[#7D8996]">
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
                <CartesianGrid stroke="#222C36" strokeDasharray="3 3" />
                <XAxis
                  dataKey="wave"
                  stroke="#7D8996"
                  tick={{ fill: '#F3F5F7', fontSize: 12, fontFamily: 'JetBrains Mono' }}
                />
                <YAxis
                  domain={[0, 80]}
                  stroke="#7D8996"
                  tick={{ fill: '#B0BAC5', fontSize: 11, fontFamily: 'Inter' }}
                  unit="%"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1117',
                    borderColor: '#222C36',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F3F5F7',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="rawDetPct"
                  name="Raw Detection Rate (%)"
                  stroke="#8B97A4"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ r: 4, fill: '#8B97A4' }}
                />
                <Line
                  type="monotone"
                  dataKey="occProbPct"
                  name="Corrected Occupancy (%)"
                  stroke="#2EA073"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#2EA073' }}
                />
                <Line
                  type="monotone"
                  dataKey="uncertaintyPct"
                  name="Sampling Uncertainty (%)"
                  stroke="#D99B38"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#D99B38' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3-Tab Diagnostic Stepper */}
        <div className="overflow-hidden rounded-xl border border-[#222C36] bg-[#141B22]">
          <div
            role="tablist"
            aria-label="Bias correction stages"
            className="grid grid-cols-1 border-b border-[#222C36] md:grid-cols-3"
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
                  className={`relative cursor-pointer border-b border-[#222C36] px-6 py-4 text-left transition-colors md:border-r md:border-b-0 md:last:border-r-0 ${
                    isActive
                      ? 'bg-[#19222B] text-[#F3F5F7]'
                      : 'bg-[#141B22] text-[#8B97A4] hover:bg-[#19222B]/60 hover:text-[#F3F5F7]'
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
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#2EA073]"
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
              <h2 className="text-xl font-semibold text-[#F3F5F7]">
                {current.headline}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#B0BAC5]">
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
                        className="rounded-lg border border-[#222C36] bg-[#0D1117] p-5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold text-[#F3F5F7]">
                            WAVE {w.wave}
                          </span>
                          <span className="text-[#7D8996]">
                            {w.surveys.toLocaleString()} surveys
                          </span>
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#B0BAC5]">Raw detections</span>
                            <span className="font-mono font-semibold text-[#F3F5F7] tabular-nums">
                              {rawPct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full rounded-full bg-[#19222B]">
                            <div
                              style={{ width: `${rawPct}%` }}
                              className="h-full rounded-full bg-[#8B97A4]"
                            />
                          </div>
                        </div>

                        <div className="mt-4 space-y-1.5 border-t border-[#222C36] pt-3 text-xs text-[#B0BAC5]">
                          <div className="flex justify-between">
                            <span>Zero/broken surveys</span>
                            <strong className="font-mono text-[#D99B38] tabular-nums">
                              {w.zeroActiveSurveys}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Mean rain</span>
                            <strong className="font-mono text-[#F3F5F7] tabular-nums">
                              {w.meanRain.toFixed(3)}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Mean noise</span>
                            <strong className="font-mono text-[#F3F5F7] tabular-nums">
                              {w.meanNoise.toFixed(3)}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Obstruction</span>
                            <strong className="font-mono text-[#F3F5F7] tabular-nums">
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
                        className="rounded-lg border border-[#222C36] bg-[#0D1117] p-5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold text-[#F3F5F7]">
                            WAVE {w.wave}
                          </span>
                          <span className="font-mono text-[#2EA073]">
                            Wt {w.meanObsWeight.toFixed(4)}
                          </span>
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#B0BAC5]">Occupancy</span>
                            <span className="font-mono font-semibold text-[#2EA073] tabular-nums">
                              {w.meanOccProb.toFixed(4)}
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full rounded-full bg-[#19222B]">
                            <div
                              style={{ width: `${occPct}%` }}
                              className="h-full rounded-full bg-[#2EA073]"
                            />
                          </div>
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#B0BAC5]">Uncertainty</span>
                            <span className="font-mono font-semibold text-[#D99B38] tabular-nums">
                              {w.meanUncertainty.toFixed(4)}
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full rounded-full bg-[#19222B]">
                            <div
                              style={{ width: `${uncPct}%` }}
                              className="h-full rounded-full bg-[#D99B38]"
                            />
                          </div>
                        </div>

                        <p className="mt-4 border-t border-[#222C36] pt-3 text-xs text-[#B0BAC5]">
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
                  <div className="rounded-lg border border-[#222C36] bg-[#0D1117] p-4">
                    <div className="mb-2 flex flex-wrap justify-between gap-2 text-xs text-[#7D8996]">
                      <span>
                        Trend Distribution ({totalPairs.toLocaleString()}{' '}
                        site-species pairs)
                      </span>
                      <span>120 Sites × 10 Species</span>
                    </div>
                    <div className="flex h-4 w-full overflow-hidden rounded-full bg-[#19222B]">
                      <div
                        style={{
                          width: `${(trends.STABLE_OR_UNCERTAIN / totalPairs) * 100}%`,
                        }}
                        className="h-full bg-[#384756]"
                      />
                      <div
                        style={{
                          width: `${Math.max((trends.GENUINE_GAIN / totalPairs) * 100, 1.8)}%`,
                        }}
                        className="h-full bg-[#2EA073]"
                      />
                      <div
                        style={{
                          width: `${Math.max((trends.GENUINE_LOSS / totalPairs) * 100, 1.2)}%`,
                        }}
                        className="h-full bg-[#E05A47]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-lg border border-[#222C36] bg-[#0D1117] p-5">
                      <div className="font-mono text-xs text-[#8B97A4]">
                        STABLE_OR_UNCERTAIN
                      </div>
                      <div className="font-display mt-2 text-3xl font-semibold text-[#F3F5F7] tabular-nums">
                        {trends.STABLE_OR_UNCERTAIN.toLocaleString()}
                      </div>
                      <p className="mt-2 text-sm text-[#B0BAC5]">
                        98.75% of pairs show no verified decline after bias
                        correction.
                      </p>
                    </div>

                    <div className="rounded-lg border border-[#2EA073]/40 bg-[#2EA073]/10 p-5">
                      <div className="font-mono text-xs text-[#2EA073]">
                        GENUINE_GAIN
                      </div>
                      <div className="font-display mt-2 text-3xl font-semibold text-[#2EA073] tabular-nums">
                        {trends.GENUINE_GAIN}
                      </div>
                      <p className="mt-2 text-sm text-[#B0BAC5]">
                        Confirmed occupancy recovery (Δp ≥ +0.25) across 5 sites.
                      </p>
                    </div>

                    <div className="rounded-lg border border-[#E05A47]/50 bg-[#E05A47]/10 p-5">
                      <div className="font-mono text-xs text-[#E05A47]">
                        GENUINE_LOSS
                      </div>
                      <div className="font-display mt-2 text-3xl font-semibold text-[#E05A47] tabular-nums">
                        {trends.GENUINE_LOSS}
                      </div>
                      <p className="mt-2 text-sm text-[#F3F5F7]">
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
