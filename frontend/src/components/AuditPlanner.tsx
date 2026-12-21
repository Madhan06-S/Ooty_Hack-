import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpDown, Check, MapPin } from 'lucide-react';
import type { AuditSiteRow, Region } from '../types/data';

interface AuditPlannerProps {
  sites: AuditSiteRow[];
  budgetLimit: number;
  budgetUsed: number;
  sitesSelected: number;
  regionsCount: Record<Region, number>;
}

type FilterRegion = 'ALL' | Region;
type SortKey =
  | 'rank'
  | 'site_id'
  | 'elevation_m'
  | 'audit_cost'
  | 'priority_score'
  | 'value_per_cost';

const REGION_FILTERS: FilterRegion[] = ['ALL', 'SOUTH', 'NORTH', 'CENTRAL'];

const REGION_COLORS: Record<Region, string> = {
  SOUTH: '#4E8C6E',
  NORTH: '#B6BCB7',
  CENTRAL: '#C84B31',
};

export function AuditPlanner({
  sites,
  budgetLimit,
  budgetUsed,
  sitesSelected,
  regionsCount,
}: AuditPlannerProps) {
  const [regionFilter, setRegionFilter] = useState<FilterRegion>('ALL');
  const [selectedOnly, setSelectedOnly] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [sortAsc, setSortAsc] = useState(true);
  const [hoveredSite, setHoveredSite] = useState<AuditSiteRow | null>(null);

  const selectedSites = useMemo(
    () => sites.filter((s) => s.selected_for_audit),
    [sites]
  );

  const topFive = useMemo(() => selectedSites.slice(0, 5), [selectedSites]);
  const activeHovered = hoveredSite ?? selectedSites[0] ?? sites[0];

  const regionalChartData = useMemo(
    () => [
      {
        region: 'SOUTH' as Region,
        sites: regionsCount.SOUTH ?? 0,
        fill: '#4E8C6E',
      },
      {
        region: 'NORTH' as Region,
        sites: regionsCount.NORTH ?? 0,
        fill: '#7F9C8E',
      },
      {
        region: 'CENTRAL' as Region,
        sites: regionsCount.CENTRAL ?? 0,
        fill: '#C84B31',
      },
    ],
    [regionsCount]
  );

  const filteredAndSorted = useMemo(() => {
    const base = sites.filter((s) => {
      if (selectedOnly && !s.selected_for_audit) return false;
      if (regionFilter !== 'ALL' && s.region !== regionFilter) return false;
      return true;
    });

    return [...base].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortAsc
        ? Number(av) - Number(bv)
        : Number(bv) - Number(av);
    });
  }, [sites, selectedOnly, regionFilter, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'rank' || key === 'site_id');
    }
  };

  return (
    <section
      id="step-5"
      aria-label="Step 5: Action Plan — 26 Sites Within 30/30 Budget"
      className="scroll-mt-20 border-b border-[#252E29] bg-[#0B0E0C] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <span className="font-mono text-xs tracking-[0.16em] text-[#4E8C6E] uppercase">
              Step 5 of 6 // Action Plan — {sitesSelected} Sites Within {budgetUsed}/{budgetLimit} Budget
            </span>
            <h2 className="font-editorial mt-2 text-3xl font-normal text-[#F2EFE9] sm:text-4xl">
              Field-verification schedule under strict regional &amp; cost constraints
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#B6BCB7] sm:text-base">
              Constraints: total cost{' '}
              <strong className="font-mono text-[#F2EFE9]">
                ≤ {budgetLimit} resource units
              </strong>{' '}
              and{' '}
              <strong className="font-mono text-[#F2EFE9]">
                ≥ 2 sites per region
              </strong>
              . The optimizer selects{' '}
              <strong className="text-[#F2EFE9]">
                {sitesSelected} sites ({budgetUsed}/{budgetLimit} units)
              </strong>{' '}
              across SOUTH ({regionsCount.SOUTH ?? 0}), NORTH (
              {regionsCount.NORTH ?? 0}), and CENTRAL (
              {regionsCount.CENTRAL ?? 0}).
            </p>
          </div>

          <div className="border border-[#252E29] bg-[#131815] px-5 py-3.5 font-mono text-xs">
            <div className="text-[#8A928C]">OPTIMIZER OUTPUT</div>
            <div className="mt-1 flex items-baseline gap-2 text-[#F2EFE9] tabular-nums">
              <span className="font-editorial text-2xl text-[#4E8C6E]">
                {budgetUsed}/{budgetLimit}
              </span>
              <span className="text-[#B6BCB7]">
                units · {sitesSelected} sites selected
              </span>
            </div>
          </div>
        </div>

        {/* Top 5 Ranked Sites Quick Summary */}
        <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {topFive.map((site, i) => {
            const isFirst = site.site_id === 'SITE-074';
            return (
              <button
                key={site.site_id}
                type="button"
                onMouseEnter={() => setHoveredSite(site)}
                onClick={() => setHoveredSite(site)}
                className={`cursor-pointer border p-4 text-left transition-colors ${
                  isFirst
                    ? 'border-[#C84B31]/65 bg-[#C84B31]/10 hover:border-[#C84B31]'
                    : 'border-[#252E29] bg-[#131815] hover:border-[#4E8C6E]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className={isFirst ? 'text-[#C84B31]' : 'text-[#4E8C6E]'}>
                    RANK #{i + 1}
                  </span>
                  <span className="text-[#9DA39E]">{site.region}</span>
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#F2EFE9]">
                  {site.site_id}
                </div>
                <div className="mt-1 font-mono text-xs text-[#B6BCB7] tabular-nums">
                  Cost: {site.audit_cost} · Score: {site.priority_score.toFixed(2)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Budget Meter + Regional Chart */}
        <div className="mb-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="border border-[#252E29] bg-[#131815] p-6 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-editorial text-xl text-[#F2EFE9]">
                  Budget Allocation Bar ({budgetUsed} / {budgetLimit} units)
                </h3>
                <p className="mt-0.5 text-sm text-[#9DA39E]">
                  Hover any segment to inspect cost, priority score, and reason
                </p>
              </div>
              <span className="font-mono text-xs text-[#4E8C6E] tabular-nums">
                100% ALLOCATED
              </span>
            </div>

            <div
              className="flex h-10 w-full gap-[2px] border border-[#252E29] bg-[#0B0E0C] p-1"
              role="group"
              aria-label="Audit budget allocation segments"
            >
              {selectedSites.map((site) => {
                const isActive = activeHovered?.site_id === site.site_id;
                const isHotspot = site.site_id === 'SITE-074';
                return (
                  <motion.button
                    key={site.site_id}
                    type="button"
                    onMouseEnter={() => setHoveredSite(site)}
                    onFocus={() => setHoveredSite(site)}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.15 }}
                    style={{ flexGrow: site.audit_cost }}
                    title={`${site.site_id} (${site.region}) · Cost: ${site.audit_cost} · Score: ${site.priority_score}`}
                    className={`relative h-full min-w-[6px] cursor-pointer transition-colors ${
                      isHotspot
                        ? 'bg-[#C84B31]'
                        : site.region === 'SOUTH'
                          ? 'bg-[#4E8C6E]'
                          : site.region === 'NORTH'
                            ? 'bg-[#6F8D7E]'
                            : 'bg-[#C89B3C]'
                    } ${isActive ? 'ring-1 ring-[#F2EFE9]' : 'opacity-85 hover:opacity-100'}`}
                  />
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-4 font-mono text-xs text-[#B6BCB7]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-[#C84B31]" /> SITE-074 Loss Hotspot
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-[#4E8C6E]" /> SOUTH ({regionsCount.SOUTH ?? 0})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-[#6F8D7E]" /> NORTH ({regionsCount.NORTH ?? 0})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-[#C89B3C]" /> CENTRAL ({regionsCount.CENTRAL ?? 0})
              </span>
            </div>

            {activeHovered && (
              <div className="mt-5 border border-[#252E29] bg-[#0B0E0C] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <MapPin
                      className="h-3.5 w-3.5"
                      style={{ color: REGION_COLORS[activeHovered.region] }}
                    />
                    <span className="font-mono text-sm font-semibold text-[#F2EFE9]">
                      {activeHovered.site_id}
                    </span>
                    <span className="border border-[#252E29] px-1.5 py-0.5 font-mono text-[11px] text-[#B6BCB7]">
                      {activeHovered.region}
                    </span>
                    <span className="font-mono text-xs text-[#9DA39E]">
                      Rank #{activeHovered.rank}
                    </span>
                  </div>
                  <div className="font-mono text-xs text-[#F2EFE9] tabular-nums">
                    Cost: {activeHovered.audit_cost} · Score:{' '}
                    {activeHovered.priority_score.toFixed(2)} · Value/Cost:{' '}
                    {activeHovered.value_per_cost.toFixed(2)}
                  </div>
                </div>
                <p className="mt-2 text-sm text-[#B6BCB7]">
                  Selection rationale: {activeHovered.reason}
                </p>
              </div>
            )}
          </div>

          <div className="border border-[#252E29] bg-[#131815] p-6 lg:col-span-5">
            <div className="mb-3 flex items-baseline justify-between">
              <div>
                <h3 className="font-editorial text-xl text-[#F2EFE9]">
                  Sites by Region
                </h3>
                <p className="mt-0.5 text-sm text-[#9DA39E]">
                  Minimum ≥ 2 sites per region satisfied
                </p>
              </div>
              <span className="font-mono text-xs text-[#B6BCB7]">
                {sitesSelected} TOTAL
              </span>
            </div>

            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={regionalChartData}
                  layout="vertical"
                  margin={{ top: 8, right: 24, left: 10, bottom: 8 }}
                >
                  <XAxis
                    type="number"
                    domain={[0, 12]}
                    stroke="#8A928C"
                    tick={{ fill: '#B6BCB7', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={{ stroke: '#252E29' }}
                    tickLine={{ stroke: '#252E29' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="region"
                    width={68}
                    stroke="#8A928C"
                    tick={{ fill: '#F2EFE9', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={{ stroke: '#252E29' }}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#181F1B' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as {
                        region: string;
                        sites: number;
                      };
                      return (
                        <div className="border border-[#252E29] bg-[#0B0E0C] px-3 py-2 font-mono text-xs text-[#F2EFE9]">
                          <div>{d.region}</div>
                          <div className="text-[#4E8C6E]">
                            Selected Sites: {d.sites}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="sites" barSize={24} radius={[0, 2, 2, 0]}>
                    {regionalChartData.map((entry) => (
                      <Cell key={entry.region} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-2 border-t border-[#252E29] pt-3 font-mono text-xs tabular-nums">
              <div>
                <span className="text-[#9DA39E]">SOUTH </span>
                <span className="text-[#F2EFE9]">{regionsCount.SOUTH ?? 0}</span>
              </div>
              <div>
                <span className="text-[#9DA39E]">NORTH </span>
                <span className="text-[#F2EFE9]">{regionsCount.NORTH ?? 0}</span>
              </div>
              <div>
                <span className="text-[#9DA39E]">CENTRAL </span>
                <span className="text-[#F2EFE9]">{regionsCount.CENTRAL ?? 0}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Controls + Sortable Table */}
        <div className="border border-[#252E29] bg-[#131815]">
          <div className="flex flex-col justify-between gap-4 border-b border-[#252E29] p-4 sm:flex-row sm:items-center sm:px-6">
            <div className="flex flex-wrap items-center gap-1.5">
              {REGION_FILTERS.map((reg) => {
                const active = regionFilter === reg;
                return (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => setRegionFilter(reg)}
                    className={`relative cursor-pointer px-3 py-1.5 font-mono text-xs transition-colors ${
                      active
                        ? 'text-[#F2EFE9]'
                        : 'text-[#9DA39E] hover:text-[#F2EFE9]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="audit-region-tab"
                        transition={{
                          type: 'spring',
                          stiffness: 340,
                          damping: 32,
                        }}
                        className="absolute inset-0 border border-[#4E8C6E]/60 bg-[#181F1B]"
                      />
                    )}
                    <span className="relative z-10">{reg}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedOnly((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-2 border px-3 py-1.5 font-mono text-xs transition-colors ${
                  selectedOnly
                    ? 'border-[#4E8C6E] bg-[#4E8C6E]/10 text-[#F2EFE9]'
                    : 'border-[#252E29] bg-[#0B0E0C] text-[#B6BCB7] hover:text-[#F2EFE9]'
                }`}
              >
                <Check
                  className={`h-3.5 w-3.5 ${selectedOnly ? 'text-[#4E8C6E]' : 'opacity-30'}`}
                />
                <span>
                  {selectedOnly
                    ? `Selected Sites (${sitesSelected})`
                    : `All Grid Sites (${sites.length})`}
                </span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#252E29] bg-[#131815] font-mono text-xs tracking-wider text-[#9DA39E] uppercase">
                  <th className="bg-[#131815] px-4 py-3.5 sm:px-6">
                    <button
                      type="button"
                      onClick={() => handleSort('rank')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F2EFE9]"
                    >
                      Rank <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="bg-[#131815] px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort('site_id')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F2EFE9]"
                    >
                      Site ID <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="bg-[#131815] px-4 py-3.5">Region</th>
                  <th className="bg-[#131815] px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('elevation_m')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F2EFE9]"
                    >
                      Elev (m) <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="bg-[#131815] px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('audit_cost')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F2EFE9]"
                    >
                      Cost <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="bg-[#131815] px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('priority_score')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F2EFE9]"
                    >
                      Priority <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="bg-[#131815] px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('value_per_cost')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F2EFE9]"
                    >
                      Val/Cost <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="bg-[#131815] px-4 py-3.5">Selected</th>
                  <th className="bg-[#131815] px-4 py-3.5 sm:pr-6">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252E29]/70 text-sm">
                {filteredAndSorted.map((row) => {
                  const isSpot = row.site_id === 'SITE-074';
                  return (
                    <tr
                      key={row.site_id}
                      onMouseEnter={() => setHoveredSite(row)}
                      className={`transition-colors ${
                        isSpot
                          ? 'bg-[#C84B31]/[0.10] hover:bg-[#C84B31]/[0.16]'
                          : 'hover:bg-[#181F1B]'
                      }`}
                    >
                      <td className="px-4 py-3.5 font-mono text-xs text-[#9DA39E] tabular-nums sm:px-6">
                        #{row.rank}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#F2EFE9]">
                        {row.site_id}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs">
                        <span
                          className={
                            row.region === 'CENTRAL'
                              ? 'text-[#C84B31]'
                              : row.region === 'SOUTH'
                                ? 'text-[#4E8C6E]'
                                : 'text-[#B6BCB7]'
                          }
                        >
                          {row.region}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-[#B6BCB7] tabular-nums">
                        {row.elevation_m.toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-[#F2EFE9] tabular-nums">
                        {row.audit_cost}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-medium text-[#F2EFE9] tabular-nums">
                        {row.priority_score.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-[#B6BCB7] tabular-nums">
                        {row.value_per_cost.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs">
                        {row.selected_for_audit ? (
                          <span className="inline-flex items-center gap-1 border border-[#4E8C6E]/50 bg-[#4E8C6E]/15 px-2 py-0.5 text-[11px] text-[#4E8C6E]">
                            Yes
                          </span>
                        ) : (
                          <span className="font-mono text-[11px] text-[#9DA39E]">
                            No
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-[#B6BCB7] sm:pr-6">
                        {isSpot ? (
                          <span className="font-medium text-[#F2EFE9]">
                            {row.reason}
                          </span>
                        ) : (
                          row.reason
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
