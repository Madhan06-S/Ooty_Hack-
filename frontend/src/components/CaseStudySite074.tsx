import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { AuditSiteRow, SiteSpeciesTrend } from '../types/data';

interface CaseStudySite074Props {
  hotspotSite: AuditSiteRow | null;
  speciesTrends: SiteSpeciesTrend[];
}

export function CaseStudySite074({
  hotspotSite,
  speciesTrends,
}: CaseStudySite074Props) {
  const [showAllSpecies, setShowAllSpecies] = useState(false);

  const losses = speciesTrends.filter((s) => s.trend_label === 'GENUINE_LOSS');
  const displayList =
    showAllSpecies || losses.length === 0 ? speciesTrends : losses;

  const siteId = hotspotSite?.site_id ?? 'SITE-074';
  const region = hotspotSite?.region ?? 'CENTRAL';
  const elev = hotspotSite?.elevation_m ?? 1143;
  const canopy = hotspotSite?.initial_canopy ?? 0.644;
  const isolation = hotspotSite?.initial_isolation ?? 0.614;
  const score = hotspotSite?.priority_score ?? 16.49;
  const cost = hotspotSite?.audit_cost ?? 1;

  return (
    <section
      aria-label={`Hotspot Case Study — ${siteId}`}
      className="pt-4 pb-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#DCE5DD] bg-[#FFFFFF] p-6 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#D9483B]/40 bg-[#D9483B]/10 px-3 py-1 text-xs font-medium text-[#D9483B]">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Priority Hotspot Spotlight</span>
            </div>

            <h2 className="font-display mt-4 text-3xl font-semibold text-[#12261D]">
              {siteId} <span className="text-[#D9483B]">({region})</span>
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-[#3B5147]">
              {losses.length > 0 ? (
                <>
                  All {losses.length} genuine local species losses in this
                  dataset concentrate at{' '}
                  <strong className="text-[#12261D]">{siteId}</strong> (elev{' '}
                  {elev.toLocaleString()} m, canopy {canopy}, isolation{' '}
                  {isolation}).
                </>
              ) : (
                <>
                  Highest-priority site in this dataset:{' '}
                  <strong className="text-[#12261D]">{siteId}</strong> (elev{' '}
                  {elev.toLocaleString()} m, canopy {canopy}, isolation{' '}
                  {isolation}).
                </>
              )}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] p-4">
                <div className="text-xs text-[#5E7368]">Priority Score</div>
                <div className="font-display mt-1 text-3xl font-semibold text-[#D9483B] tabular-nums">
                  {score.toFixed(2)}
                </div>
                <div className="mt-1 text-xs text-[#3B5147]">
                  Rank #1 priority site
                </div>
              </div>
              <div className="rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] p-4">
                <div className="text-xs text-[#5E7368]">Audit Cost</div>
                <div className="font-display mt-1 text-3xl font-semibold text-[#12261D] tabular-nums">
                  {cost} {cost === 1 ? 'unit' : 'units'}
                </div>
                <div className="mt-1 text-xs text-[#16795A]">
                  Selected for first visit
                </div>
              </div>
            </div>

            {siteId === 'SITE-074' && (
              <div className="mt-5 rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] p-4">
                <div className="text-xs font-semibold text-[#C77A12]">
                  Why Raw Counts Missed SP06 &amp; SP09
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#3B5147]">
                  Raw sensors logged{' '}
                  <span className="font-mono text-xs text-[#12261D]">
                    0 → 0
                  </span>{' '}
                  for both SP06 and SP09. Effort- and habitat-weighted occupancy
                  uncovered their high W0 baseline and steep W3 collapse.
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#DCE5DD] bg-[#FFFFFF] p-6 lg:col-span-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE5DD] pb-4">
              <div>
                <h3 className="text-lg font-semibold text-[#12261D]">
                  W0 → W3 Occupancy Drop Bars ({siteId})
                </h3>
                <p className="mt-0.5 text-xs text-[#5E7368]">
                  {losses.length > 0 && !showAllSpecies
                    ? `Showing ${losses.length} genuine losses (${losses.map((l) => l.species_id).join(', ')})`
                    : `Showing all ${speciesTrends.length} species at ${siteId}`}
                </p>
              </div>

              {losses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllSpecies((v) => !v)}
                  className="cursor-pointer rounded-lg border border-[#DCE5DD] bg-[#F1F5F1] px-3 py-1.5 text-xs font-medium text-[#12261D] transition-colors hover:border-[#16795A]"
                >
                  {showAllSpecies
                    ? `Show ${losses.length} Losses Only`
                    : `Show All ${speciesTrends.length} Species`}
                </button>
              )}
            </div>

            <div className="space-y-3.5">
              {displayList.map((sp) => {
                const isLoss = sp.trend_label === 'GENUINE_LOSS';
                const startPct = Math.round(sp.prob_start * 1000) / 10;
                const endPct = Math.round(sp.prob_end * 1000) / 10;
                const leftPct = Math.min(startPct, endPct);
                const spanPct = Math.max(Math.abs(endPct - startPct), 1.5);

                return (
                  <div
                    key={sp.species_id}
                    className={`rounded-lg border p-4 ${
                      isLoss
                        ? 'border-[#D9483B]/45 bg-[#D9483B]/10'
                        : 'border-[#DCE5DD] bg-[#F4F7F4]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`font-mono text-sm font-semibold ${
                            isLoss ? 'text-[#D9483B]' : 'text-[#12261D]'
                          }`}
                        >
                          {sp.species_id}
                        </span>
                        <span className="text-sm text-[#3B5147] capitalize">
                          {sp.guild}
                        </span>
                        <span className="rounded bg-[#F1F5F1] px-2 py-0.5 font-mono text-[11px] text-[#5E7368]">
                          Wt {sp.conservation_weight}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                        <span className="text-[#5E7368]">
                          Raw: {sp.raw_start} → {sp.raw_end}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 font-medium ${
                            isLoss
                              ? 'bg-[#D9483B]/20 text-[#D9483B]'
                              : 'bg-[#F1F5F1] text-[#3B5147]'
                          }`}
                        >
                          Δ {sp.delta_prob > 0 ? '+' : ''}
                          {sp.delta_prob.toFixed(3)} ({sp.trend_label})
                        </span>
                      </div>
                    </div>

                    <div className="mt-3">
                      <div className="mb-1 flex justify-between font-mono text-xs text-[#5E7368]">
                        <span>0%</span>
                        <span>
                          W0: {startPct.toFixed(1)}% → W3:{' '}
                          <strong
                            className={
                              isLoss ? 'text-[#D9483B]' : 'text-[#12261D]'
                            }
                          >
                            {endPct.toFixed(1)}%
                          </strong>
                        </span>
                        <span>100%</span>
                      </div>

                      <div className="relative h-4 w-full rounded-full bg-[#F1F5F1]">
                        <div
                          style={{ left: `${leftPct}%`, width: `${spanPct}%` }}
                          className={`absolute top-1/2 h-[3px] -translate-y-1/2 ${
                            isLoss
                              ? 'bg-[#D9483B]'
                              : sp.delta_prob >= 0
                                ? 'bg-[#16795A]'
                                : 'bg-[#C77A12]'
                          }`}
                        />
                        <div
                          style={{ left: `${startPct}%` }}
                          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#12261D] bg-[#F4F7F4]"
                        />
                        <div
                          style={{ left: `${endPct}%` }}
                          className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                            isLoss
                              ? 'bg-[#D9483B] ring-4 ring-[#D9483B]/25'
                              : 'bg-[#16795A]'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
