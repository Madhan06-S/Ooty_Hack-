import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import type { SiteSpeciesTrend } from '../types/data';

interface CaseStudySite074Props {
  speciesTrends: SiteSpeciesTrend[];
}

export function CaseStudySite074({ speciesTrends }: CaseStudySite074Props) {
  const [showAllSpecies, setShowAllSpecies] = useState(false);

  const losses = speciesTrends.filter((s) => s.trend_label === 'GENUINE_LOSS');
  const displayList = showAllSpecies ? speciesTrends : losses;

  return (
    <section
      id="site-074"
      className="border-b border-[#252E29] bg-[#0B0E0C] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Editorial Spotlight Header */}
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 border border-[#C84B31]/50 bg-[#C84B31]/10 px-3 py-1 font-mono text-[11px] tracking-wider text-[#C84B31] uppercase">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>03 // Case Study Spotlight</span>
            </div>

            <h2 className="font-editorial mt-4 text-4xl font-normal text-[#F2EFE9] sm:text-5xl">
              SITE-074 <span className="text-[#C84B31]">(CENTRAL)</span>
            </h2>

            <p className="mt-4 text-base leading-relaxed text-[#9DA39E]">
              Out of 1,200 site-and-species pairs, all three confirmed wildlife
              losses happen right here. Located at{' '}
              <span className="font-mono text-[#F2EFE9]">1,143 m</span>{' '}
              elevation with{' '}
              <span className="font-mono text-[#F2EFE9]">64.4%</span> forest
              canopy and{' '}
              <span className="font-mono text-[#F2EFE9]">0.614</span> isolation,
              three separate animal groups experienced steep, real declines
              between Wave 0 and Wave 3.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-px border border-[#252E29] bg-[#252E29]">
              <div className="bg-[#131815] p-4">
                <div className="font-mono text-[11px] text-[#6C746E]">
                  PRIORITY SCORE
                </div>
                <div className="font-editorial mt-1 text-3xl text-[#C84B31] tabular-nums">
                  16.49
                </div>
                <div className="mt-1 font-mono text-[11px] text-[#9DA39E]">
                  #1 highest-urgency site
                </div>
              </div>
              <div className="bg-[#131815] p-4">
                <div className="font-mono text-[11px] text-[#6C746E]">
                  VISIT COST
                </div>
                <div className="font-editorial mt-1 text-3xl text-[#F2EFE9] tabular-nums">
                  1 unit
                </div>
                <div className="mt-1 font-mono text-[11px] text-[#4E8C6E]">
                  Selected for first field visit
                </div>
              </div>
            </div>

            <div className="mt-6 border border-[#252E29] bg-[#131815] p-5">
              <div className="font-mono text-[11px] tracking-wider text-[#C89B3C] uppercase">
                Why Simple Counts Missed SP06 &amp; SP09
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#9DA39E]">
                Raw sensors logged{' '}
                <span className="font-mono text-[#F2EFE9]">0 → 0</span> for both{' '}
                <span className="font-mono text-[#F2EFE9]">SP06</span> (canopy
                bird) and <span className="font-mono text-[#F2EFE9]">SP09</span>{' '}
                (nocturnal mammal). Because our model accounts for habitat and
                weak survey effort in Wave 0, it caught their sharp drop before
                they vanished silently.
              </p>
            </div>
          </div>

          {/* W0 -> W3 Visual Delta Markers */}
          <div className="lg:col-span-7">
            <div className="border border-[#252E29] bg-[#131815] p-6 sm:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#252E29] pb-4">
                <div>
                  <h3 className="font-editorial text-2xl text-[#F2EFE9]">
                    W0 → W3 Wildlife Drop Markers
                  </h3>
                  <p className="mt-1 font-mono text-xs text-[#6C746E]">
                    Change in estimated presence from start (W0) to end (W3)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAllSpecies((v) => !v)}
                  className="border border-[#252E29] bg-[#0B0E0C] px-3 py-1.5 font-mono text-[11px] text-[#9DA39E] transition-colors hover:border-[#4E8C6E] hover:text-[#F2EFE9]"
                >
                  {showAllSpecies
                    ? 'Show 3 Genuine Losses Only'
                    : `Show All ${speciesTrends.length} Species at SITE-074`}
                </button>
              </div>

              <div className="space-y-4">
                {displayList.map((sp, idx) => {
                  const isLoss = sp.trend_label === 'GENUINE_LOSS';
                  const startPct = Math.round(sp.prob_start * 1000) / 10;
                  const endPct = Math.round(sp.prob_end * 1000) / 10;
                  const leftPct = Math.min(startPct, endPct);
                  const spanPct = Math.max(Math.abs(endPct - startPct), 1.2);

                  return (
                    <motion.div
                      key={sp.species_id}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.4, delay: idx * 0.05 }}
                      className={`border p-4 ${
                        isLoss
                          ? 'border-[#C84B31]/55 bg-[#C84B31]/[0.06]'
                          : 'border-[#252E29] bg-[#0B0E0C]/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-mono text-sm font-semibold ${
                              isLoss ? 'text-[#C84B31]' : 'text-[#F2EFE9]'
                            }`}
                          >
                            {sp.species_id}
                          </span>
                          <span className="font-mono text-xs text-[#9DA39E] capitalize">
                            {sp.guild}
                          </span>
                          <span className="border border-[#252E29] px-1.5 py-0.5 font-mono text-[10px] text-[#6C746E]">
                            Wt {sp.conservation_weight}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                          <span className="text-[#6C746E]">
                            Raw: {sp.raw_start} → {sp.raw_end}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[11px] font-medium ${
                              isLoss
                                ? 'bg-[#C84B31]/20 text-[#C84B31]'
                                : 'bg-[#252E29]/60 text-[#9DA39E]'
                            }`}
                          >
                            {sp.delta_prob > 0 ? '+' : ''}
                            {sp.delta_prob.toFixed(3)} ({sp.trend_label})
                          </span>
                        </div>
                      </div>

                      <div className="mt-4">
                        <div className="mb-1.5 flex justify-between font-mono text-[10px] text-[#6C746E]">
                          <span>0%</span>
                          <span className="text-[#9DA39E]">
                            W0: {startPct.toFixed(1)}% → W3:{' '}
                            <strong
                              className={
                                isLoss ? 'text-[#C84B31]' : 'text-[#F2EFE9]'
                              }
                            >
                              {endPct.toFixed(1)}%
                            </strong>
                          </span>
                          <span>100%</span>
                        </div>

                        <div className="relative h-5 w-full bg-[#0B0E0C] px-1">
                          <div className="absolute inset-y-0 left-1/4 w-px bg-[#252E29]/60" />
                          <div className="absolute inset-y-0 left-1/2 w-px bg-[#252E29]/60" />
                          <div className="absolute inset-y-0 left-3/4 w-px bg-[#252E29]/60" />

                          <motion.div
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.55, delay: idx * 0.05 }}
                            style={{
                              left: `${leftPct}%`,
                              width: `${spanPct}%`,
                              transformOrigin:
                                sp.delta_prob < 0 ? 'right center' : 'left center',
                            }}
                            className={`absolute top-1/2 h-[2px] -translate-y-1/2 ${
                              isLoss
                                ? 'bg-[#C84B31]'
                                : sp.delta_prob >= 0
                                  ? 'bg-[#4E8C6E]/70'
                                  : 'bg-[#C89B3C]/70'
                            }`}
                          />

                          <div
                            style={{ left: `${startPct}%` }}
                            title={`W0 odds: ${sp.prob_start.toFixed(4)}`}
                            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F2EFE9] bg-[#0B0E0C]"
                          />

                          <div
                            style={{ left: `${endPct}%` }}
                            title={`W3 odds: ${sp.prob_end.toFixed(4)}`}
                            className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                              isLoss
                                ? 'bg-[#C84B31] ring-4 ring-[#C84B31]/20'
                                : 'bg-[#4E8C6E]'
                            }`}
                          />
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#252E29] pt-4 font-mono text-[11px] text-[#6C746E]">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#F2EFE9] bg-[#0B0E0C]" />
                    Wave 0 Start
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#C84B31]" />
                    Wave 3 Real Loss
                  </span>
                </div>
                <span>Flagged as genuine loss when drop exceeds 25 pts</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
