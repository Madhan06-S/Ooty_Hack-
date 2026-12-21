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
      id="step-4"
      aria-label="Step 4: Where Animals Are Really Disappearing — SITE-074 Case Study"
      className="scroll-mt-20 border-b border-[#252E29] bg-[#0B0E0C] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Editorial Spotlight Header */}
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 border border-[#C84B31]/50 bg-[#C84B31]/10 px-3 py-1 font-mono text-xs tracking-wider text-[#C84B31] uppercase">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Step 4 of 6 // Where Animals Are Really Disappearing</span>
            </div>

            <h2 className="font-editorial mt-4 text-4xl font-normal text-[#F2EFE9] sm:text-5xl">
              SITE-074 <span className="text-[#C84B31]">(CENTRAL)</span>
            </h2>

            <p className="mt-4 text-[15px] leading-relaxed text-[#B6BCB7] sm:text-base">
              All three genuine local losses across the entire 1,200-pair matrix
              converge at <strong className="text-[#F2EFE9]">SITE-074</strong>{' '}
              (elevation 1,143 m, canopy 0.644, isolation 0.614). Three separate
              species guilds—SP06, SP08, and SP09—declined steeply between W0
              and W3.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-px border border-[#252E29] bg-[#252E29]">
              <div className="bg-[#131815] p-5">
                <div className="font-mono text-xs text-[#9DA39E]">
                  PRIORITY SCORE
                </div>
                <div className="font-editorial mt-1 text-4xl text-[#C84B31] tabular-nums">
                  16.49
                </div>
                <div className="mt-1 text-sm text-[#B6BCB7]">
                  Rank #1 of 120 sites
                </div>
              </div>
              <div className="bg-[#131815] p-5">
                <div className="font-mono text-xs text-[#9DA39E]">
                  VISIT COST
                </div>
                <div className="font-editorial mt-1 text-4xl text-[#F2EFE9] tabular-nums">
                  1 unit
                </div>
                <div className="mt-1 text-sm text-[#4E8C6E]">
                  Selected for first audit
                </div>
              </div>
            </div>

            <div className="mt-6 border border-[#252E29] bg-[#131815] p-5">
              <h3 className="font-mono text-xs tracking-wider text-[#C89B3C] uppercase">
                Why Raw Counts Missed SP06 &amp; SP09
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#B6BCB7]">
                Raw sensors logged{' '}
                <code className="font-mono text-xs text-[#F2EFE9]">0 → 0</code>{' '}
                for both{' '}
                <strong className="text-[#F2EFE9]">SP06</strong> (canopy bird)
                and <strong className="text-[#F2EFE9]">SP09</strong> (nocturnal
                mammal). Adjusting for habitat and weak W0 effort exposed their
                steep drop before they disappeared silently.
              </p>
            </div>
          </div>

          {/* W0 -> W3 Species Drop Cards */}
          <div className="lg:col-span-7">
            <div className="border border-[#252E29] bg-[#131815] p-6 sm:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#252E29] pb-4">
                <div>
                  <h3 className="font-editorial text-2xl text-[#F2EFE9]">
                    W0 → W3 Occupancy Drop Bars (SITE-074)
                  </h3>
                  <p className="mt-1 text-sm text-[#9DA39E]">
                    Showing 3 genuine local losses (SP06, SP08, SP09)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAllSpecies((v) => !v)}
                  className="cursor-pointer border border-[#252E29] bg-[#0B0E0C] px-3.5 py-2 font-mono text-xs text-[#B6BCB7] transition-colors hover:border-[#4E8C6E] hover:text-[#F2EFE9]"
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
                  const spanPct = Math.max(Math.abs(endPct - startPct), 1.5);

                  return (
                    <motion.div
                      key={sp.species_id}
                      initial={{ opacity: 0, y: 8 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.35, delay: idx * 0.04 }}
                      className={`border p-5 ${
                        isLoss
                          ? 'border-[#C84B31]/60 bg-[#C84B31]/[0.07]'
                          : 'border-[#252E29] bg-[#0B0E0C]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-mono text-base font-semibold ${
                              isLoss ? 'text-[#C84B31]' : 'text-[#F2EFE9]'
                            }`}
                          >
                            {sp.species_id}
                          </span>
                          <span className="text-sm text-[#B6BCB7] capitalize">
                            {sp.guild}
                          </span>
                          <span className="border border-[#252E29] px-2 py-0.5 font-mono text-[11px] text-[#9DA39E]">
                            Wt {sp.conservation_weight}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                          <span className="text-[#9DA39E]">
                            Raw: {sp.raw_start} → {sp.raw_end}
                          </span>
                          <span
                            className={`px-2 py-0.5 font-medium ${
                              isLoss
                                ? 'bg-[#C84B31]/20 text-[#C84B31]'
                                : 'bg-[#252E29]/70 text-[#B6BCB7]'
                            }`}
                          >
                            Δ {sp.delta_prob > 0 ? '+' : ''}
                            {sp.delta_prob.toFixed(3)} ({sp.trend_label})
                          </span>
                        </div>
                      </div>

                      <div className="mt-4">
                        <div className="mb-1.5 flex justify-between font-mono text-xs text-[#9DA39E]">
                          <span>0%</span>
                          <span>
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

                        <div className="relative h-5 w-full bg-[#131815] px-1">
                          <div className="absolute inset-y-0 left-1/4 w-px bg-[#252E29]" />
                          <div className="absolute inset-y-0 left-1/2 w-px bg-[#252E29]" />
                          <div className="absolute inset-y-0 left-3/4 w-px bg-[#252E29]" />

                          <div
                            style={{
                              left: `${leftPct}%`,
                              width: `${spanPct}%`,
                            }}
                            className={`absolute top-1/2 h-[3px] -translate-y-1/2 ${
                              isLoss
                                ? 'bg-[#C84B31]'
                                : sp.delta_prob >= 0
                                  ? 'bg-[#4E8C6E]'
                                  : 'bg-[#C89B3C]'
                            }`}
                          />

                          <div
                            style={{ left: `${startPct}%` }}
                            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F2EFE9] bg-[#0B0E0C]"
                          />

                          <div
                            style={{ left: `${endPct}%` }}
                            className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                              isLoss
                                ? 'bg-[#C84B31] ring-4 ring-[#C84B31]/25'
                                : 'bg-[#4E8C6E]'
                            }`}
                          />
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
