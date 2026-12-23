import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDataset } from '../../context/DatasetContext';
import type { HumanReviewStatus } from '../../types/platform';

const STATUS_OPTIONS: HumanReviewStatus[] = [
  'Needs review',
  'Under investigation',
  'Confirmed known species',
  'Unresolved',
  'Rejected as noise',
];

export function MapAuditAndReviewSection() {
  const {
    dataset,
    audioItems,
    imageItems,
    settings,
    updateSettings,
    expertReviews,
    setReviewStatus,
  } = useDataset();

  const [regionFilter, setRegionFilter] = useState<'ALL' | 'NORTH' | 'CENTRAL' | 'SOUTH'>('ALL');
  const [selectedOnly, setSelectedOnly] = useState(true);
  const [siteQuery, setSiteQuery] = useState('');

  const obs = dataset?.mapObservations ?? [];
  const auditSites = dataset?.auditSites ?? [];

  const filteredObs = useMemo(
    () => (regionFilter === 'ALL' ? obs : obs.filter((o) => o.region === regionFilter)),
    [obs, regionFilter]
  );

  const visibleAuditSites = useMemo(() => {
    const q = siteQuery.trim().toLowerCase();
    return auditSites.filter((s) => {
      if (selectedOnly && !s.selected_for_audit) return false;
      if (regionFilter !== 'ALL' && s.region !== regionFilter) return false;
      if (
        q &&
        !s.site_id.toLowerCase().includes(q) &&
        !s.reason.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [auditSites, selectedOnly, regionFilter, siteQuery]);

  const investigationItems = useMemo(
    () => [
      ...(dataset?.investigationItems ?? []),
      ...audioItems
        .filter((a) => a.status !== 'KNOWN_SPECIES')
        .map((a, idx) => ({
          id: a.id,
          siteId: 'Uploaded Audio',
          speciesId: a.predictedSpecies,
          evidenceSummary: `${a.filename} · SNR ${a.snrDb} dB`,
          closestKnown: a.predictedSpecies,
          similarityScore: Number((1 - a.noveltyScore).toFixed(3)),
          ecologicalContext: `${a.peakFreqHz} Hz peak`,
          uncertainty: a.noveltyScore,
          clusterLabel: 'Audio QA',
          priorityScore: Number((10 - idx * 0.2).toFixed(2)),
        })),
      ...imageItems
        .filter((im) => im.status !== 'KNOWN_SPECIES')
        .map((im, idx) => ({
          id: im.id,
          siteId: 'Uploaded Image',
          speciesId: im.predictedSpecies,
          evidenceSummary: `${im.filename} · Blur ${im.blurScore}`,
          closestKnown: im.predictedSpecies,
          similarityScore: Number((1 - im.noveltyScore).toFixed(3)),
          ecologicalContext: `Bright ${im.brightness}`,
          uncertainty: im.noveltyScore,
          clusterLabel: 'Image QA',
          priorityScore: Number((10 - idx * 0.2).toFixed(2)),
        })),
    ],
    [dataset, audioItems, imageItems]
  );

  const regionalChartData = dataset
    ? [
        { region: 'SOUTH', sites: dataset.summary.regions.SOUTH },
        { region: 'NORTH', sites: dataset.summary.regions.NORTH },
        { region: 'CENTRAL', sites: dataset.summary.regions.CENTRAL },
      ]
    : [];

  return (
    <section
      id="sec-map-audit"
      aria-label="Biodiversity Map, Field Audit Plan, and Review"
      className="scroll-mt-20 space-y-6 border-t border-[#252E29] pt-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-xs tracking-widest text-[#8E9791] uppercase">
            05 / Spatial Distribution, Field Audit &amp; Verification
          </div>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#F2EFE9] sm:text-3xl">
            Regional Map, 26-Site Field Audit Plan &amp; Expert Review
          </h2>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#252E29] bg-[#131815] px-3 py-1.5 text-xs text-[#F2EFE9]">
          <input
            type="checkbox"
            checked={settings.maskCoordinates}
            onChange={(e) => updateSettings({ maskCoordinates: e.target.checked })}
          />
          <span>Mask Sensitive Coordinates</span>
        </label>
      </div>

      {/* Spatial Distribution + Regional Coverage Bar */}
      {dataset && (obs.length > 0 || regionalChartData.length > 0) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {obs.length > 0 && (
            <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
                  {dataset.hasRealCoordinates
                    ? 'Geographic Distribution (Lat / Lon)'
                    : 'Regional Elevation Transect View (No GPS in CSV)'}
                </h3>
                <div className="flex gap-3 font-mono text-[11px] text-[#B4BBB6]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#4E8C6E]" /> Monitored
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#C89B3C]" /> Audit
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#C84B31]" /> Loss
                  </span>
                </div>
              </div>

              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart>
                    <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      dataKey={dataset.hasRealCoordinates ? 'lon' : 'idx'}
                      name={dataset.hasRealCoordinates ? 'Lon' : 'Site Index'}
                      stroke="#B4BBB6"
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis
                      type="number"
                      dataKey={dataset.hasRealCoordinates ? 'lat' : 'elevationM'}
                      name={dataset.hasRealCoordinates ? 'Lat' : 'Elevation (m)'}
                      unit={dataset.hasRealCoordinates ? '°' : 'm'}
                      stroke="#B4BBB6"
                      tick={{ fontSize: 11 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0B0E0C',
                        borderColor: '#252E29',
                        borderRadius: 8,
                        color: '#F2EFE9',
                      }}
                      formatter={(_v, _n, p) => [
                        `${p.payload.region} · ${p.payload.elevationM}m · ${p.payload.status}`,
                        p.payload.siteId,
                      ]}
                    />
                    <Scatter
                      data={filteredObs.map((o, idx) => ({ ...o, idx: idx + 1 }))}
                      isAnimationActive={false}
                    >
                      {filteredObs.map((o) => (
                        <Cell
                          key={o.id}
                          fill={
                            o.status === 'GENUINE_LOSS'
                              ? '#C84B31'
                              : o.status === 'UNKNOWN_CANDIDATE'
                                ? '#C89B3C'
                                : '#4E8C6E'
                          }
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Budget Allocation & Regional Coverage */}
          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-5">
            <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
              Audit Budget &amp; Regional Allocation
            </h3>
            <div className="mt-3 rounded-lg border border-[#252E29] bg-[#0B0E0C] p-4">
              <div className="flex justify-between font-mono text-xs">
                <span className="text-[#8E9791]">Resource Budget Used</span>
                <span className="font-semibold text-[#4E8C6E]">
                  {dataset.summary.budgetUsed} / {dataset.summary.budgetLimit} units (
                  {dataset.summary.sitesSelected} sites)
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#131815]">
                <div
                  className="h-full bg-[#4E8C6E]"
                  style={{
                    width: `${Math.min(100, (dataset.summary.budgetUsed / Math.max(dataset.summary.budgetLimit, 1)) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="mt-4 h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regionalChartData} layout="vertical">
                  <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                  <XAxis type="number" stroke="#B4BBB6" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="region" stroke="#F2EFE9" width={72} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B0E0C',
                      borderColor: '#252E29',
                      borderRadius: 8,
                      color: '#F2EFE9',
                    }}
                  />
                  <Bar
                    dataKey="sites"
                    name="Selected Sites"
                    fill="#4E8C6E"
                    radius={[0, 4, 4, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Priority Audit Sites Cards */}
      {auditSites.length > 0 && (
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
                Recommended Field Verification Sites ({visibleAuditSites.length})
              </h3>
              <p className="text-sm text-[#B4BBB6]">
                Filter by region or inspect every ranked transect selected inside the audit budget.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 'NORTH', 'CENTRAL', 'SOUTH'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRegionFilter(r)}
                  className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs ${
                    regionFilter === r
                      ? 'bg-[#4E8C6E] text-[#0B0E0C]'
                      : 'border border-[#252E29] bg-[#0B0E0C] text-[#B4BBB6]'
                  }`}
                >
                  {r}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSelectedOnly((v) => !v)}
                className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs ${
                  selectedOnly
                    ? 'border border-[#4E8C6E]/60 bg-[#4E8C6E]/15 text-[#4E8C6E]'
                    : 'border border-[#252E29] bg-[#0B0E0C] text-[#B4BBB6]'
                }`}
              >
                {selectedOnly ? 'Selected Only' : 'All Sites'}
              </button>
              <input
                type="search"
                placeholder="Search site..."
                value={siteQuery}
                onChange={(e) => setSiteQuery(e.target.value)}
                className="w-40 rounded border border-[#252E29] bg-[#0B0E0C] px-2.5 py-1 font-mono text-xs text-[#F2EFE9] focus:border-[#4E8C6E] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {visibleAuditSites.slice(0, 28).map((s) => {
              const hasLoss = s.reason.toLowerCase().includes('loss');
              return (
                <div
                  key={s.site_id}
                  className={`rounded-lg border p-3.5 ${
                    hasLoss
                      ? 'border-[#C84B31]/60 bg-[#C84B31]/10'
                      : s.selected_for_audit
                        ? 'border-[#4E8C6E]/40 bg-[#0B0E0C]'
                        : 'border-[#252E29] bg-[#0B0E0C] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-semibold text-[#F2EFE9]">
                      #{s.rank} · {s.site_id}
                    </span>
                    <span className="rounded bg-[#131815] px-1.5 py-0.5 text-[10px] text-[#B4BBB6]">
                      {s.region} · Cost {s.audit_cost}
                    </span>
                  </div>
                  <div className="mt-1.5 font-mono text-xs text-[#C89B3C]">
                    Score {s.priority_score.toFixed(2)} · {s.elevation_m}m
                  </div>
                  <p className="mt-1 text-xs text-[#B4BBB6]">{s.reason}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Human Investigation Review Cards + Threshold Sliders */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {investigationItems.length > 0 && (
          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
                Expert Investigation Sign-Off ({investigationItems.length})
              </h3>
              <span className="font-mono text-[11px] text-[#C89B3C]">
                Human Review Statuses (Saved Locally)
              </span>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {investigationItems.slice(0, 12).map((it) => {
                const current = expertReviews[it.id] ?? 'Needs review';
                return (
                  <div
                    key={it.id}
                    className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#F2EFE9]">
                        {it.id}
                      </span>
                      <span className="font-mono text-[11px] text-[#C84B3C]">
                        Uncert {it.uncertainty}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#B4BBB6]">{it.evidenceSummary}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-[11px] text-[#8E9791]">
                        {it.closestKnown}
                      </span>
                      <select
                        aria-label={`Human review status for ${it.id}`}
                        value={current}
                        onChange={(e) =>
                          setReviewStatus(it.id, e.target.value as HumanReviewStatus)
                        }
                        className="rounded border border-[#252E29] bg-[#131815] px-2 py-1 text-xs text-[#F2EFE9]"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div
          className={`space-y-4 rounded-xl border border-[#252E29] bg-[#131815] p-6 ${
            investigationItems.length > 0 ? 'lg:col-span-4' : 'lg:col-span-12'
          }`}
        >
          <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
            Detection &amp; Quality Gates
          </h3>
          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#F2EFE9]">Known Confidence Gate</span>
              <span className="font-mono text-[#4E8C6E]">
                {(settings.knownConfidenceThreshold * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min={0.4}
              max={0.95}
              step={0.01}
              value={settings.knownConfidenceThreshold}
              onChange={(e) =>
                updateSettings({ knownConfidenceThreshold: Number(e.target.value) })
              }
              className="mt-1.5 w-full accent-[#4E8C6E]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#F2EFE9]">Novelty Flag Cutoff</span>
              <span className="font-mono text-[#C84B31]">
                {(settings.unknownNoveltyThreshold * 100).toFixed(0)}%
              </span>
            </div>
            <input
              type="range"
              min={0.25}
              max={0.85}
              step={0.01}
              value={settings.unknownNoveltyThreshold}
              onChange={(e) =>
                updateSettings({ unknownNoveltyThreshold: Number(e.target.value) })
              }
              className="mt-1.5 w-full accent-[#C84B31]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs">
              <span className="text-[#F2EFE9]">Minimum Audio SNR</span>
              <span className="font-mono text-[#C89B3C]">{settings.noiseSnrMinDb} dB</span>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              step={0.5}
              value={settings.noiseSnrMinDb}
              onChange={(e) => updateSettings({ noiseSnrMinDb: Number(e.target.value) })}
              className="mt-1.5 w-full accent-[#C89B3C]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
