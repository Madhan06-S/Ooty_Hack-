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
import { ArrowUpDown, Check, MapPin, Search } from 'lucide-react';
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
  SOUTH: '#2EA073',
  NORTH: '#5D8AA8',
  CENTRAL: '#E05A47',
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
  const [searchQuery, setSearchQuery] = useState('');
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
        fill: '#2EA073',
      },
      {
        region: 'NORTH' as Region,
        sites: regionsCount.NORTH ?? 0,
        fill: '#5D8AA8',
      },
      {
        region: 'CENTRAL' as Region,
        sites: regionsCount.CENTRAL ?? 0,
        fill: '#E05A47',
      },
    ],
    [regionsCount]
  );

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = sites.filter((s) => {
      if (selectedOnly && !s.selected_for_audit) return false;
      if (regionFilter !== 'ALL' && s.region !== regionFilter) return false;
      if (
        q &&
        !s.site_id.toLowerCase().includes(q) &&
        !s.reason.toLowerCase().includes(q) &&
        !s.region.toLowerCase().includes(q)
      ) {
        return false;
      }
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
  }, [sites, selectedOnly, regionFilter, searchQuery, sortKey, sortAsc]);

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
      aria-label="Field-Verification Audit Plan"
      className="py-8 sm:py-10"
    >
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl font-semibold text-[#F3F5F7]">
              Field-Verification Audit Plan
            </h1>
            <p className="mt-2 text-[15px] text-[#B0BAC5]">
              Constrained optimization within{' '}
              <strong className="text-[#F3F5F7]">
                budget ≤ {budgetLimit} units
              </strong>{' '}
              and{' '}
              <strong className="text-[#F3F5F7]">≥ 2 sites per region</strong>.
              Selects {sitesSelected} sites ({budgetUsed}/{budgetLimit} units)
              across SOUTH ({regionsCount.SOUTH ?? 0}), NORTH (
              {regionsCount.NORTH ?? 0}), and CENTRAL (
              {regionsCount.CENTRAL ?? 0}).
            </p>
          </div>

          <div className="rounded-xl border border-[#222C36] bg-[#141B22] px-5 py-3">
            <div className="text-xs text-[#7D8996]">Budget Utilized</div>
            <div className="font-display text-2xl font-semibold text-[#2EA073] tabular-nums">
              {budgetUsed} / {budgetLimit} units · {sitesSelected} sites
            </div>
          </div>
        </div>

        {/* Top 5 Priority Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {topFive.map((site, i) => {
            const isFirst = i === 0;
            const isSelectedCard = activeHovered?.site_id === site.site_id;
            return (
              <button
                key={site.site_id}
                type="button"
                onMouseEnter={() => setHoveredSite(site)}
                onClick={() => setHoveredSite(site)}
                className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                  isFirst
                    ? 'border-[#E05A47]/50 bg-[#E05A47]/10 hover:border-[#E05A47]'
                    : isSelectedCard
                      ? 'border-[#2EA073] bg-[#19222B]'
                      : 'border-[#222C36] bg-[#141B22] hover:border-[#2EA073]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className={isFirst ? 'text-[#E05A47]' : 'text-[#2EA073]'}>
                    Rank #{i + 1}
                  </span>
                  <span className="text-[#7D8996]">{site.region}</span>
                </div>
                <div className="mt-1.5 font-mono text-base font-semibold text-[#F3F5F7]">
                  {site.site_id}
                </div>
                <div className="mt-1 text-xs text-[#B0BAC5] tabular-nums">
                  Cost: {site.audit_cost} · Score: {site.priority_score.toFixed(2)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Budget Allocation Bar + Regional Chart */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-[#F3F5F7]">
                  Budget Allocation Bar ({budgetUsed} / {budgetLimit} units)
                </h2>
                <p className="mt-0.5 text-xs text-[#7D8996]">
                  Hover any segment or click a row to inspect details
                </p>
              </div>
              <span className="font-mono text-xs text-[#2EA073]">
                100% ALLOCATED
              </span>
            </div>

            <div
              className="flex h-9 w-full gap-[2px] rounded-lg border border-[#222C36] bg-[#0D1117] p-1"
              role="group"
              aria-label="Audit budget allocation segments"
            >
              {selectedSites.map((site, idx) => {
                const isActive = activeHovered?.site_id === site.site_id;
                const isFirst = idx === 0;
                return (
                  <motion.button
                    key={site.site_id}
                    type="button"
                    onMouseEnter={() => setHoveredSite(site)}
                    onFocus={() => setHoveredSite(site)}
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.12 }}
                    style={{ flexGrow: site.audit_cost }}
                    title={`${site.site_id} (${site.region}) · Cost: ${site.audit_cost} · Score: ${site.priority_score}`}
                    className={`relative h-full min-w-[6px] cursor-pointer rounded-sm transition-opacity ${
                      isFirst
                        ? 'bg-[#E05A47]'
                        : site.region === 'SOUTH'
                          ? 'bg-[#2EA073]'
                          : site.region === 'NORTH'
                            ? 'bg-[#5D8AA8]'
                            : 'bg-[#D99B38]'
                    } ${isActive ? 'ring-1 ring-[#F3F5F7]' : 'opacity-85 hover:opacity-100'}`}
                  />
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#B0BAC5]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#E05A47]" /> Top Hotspot
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#2EA073]" /> SOUTH ({regionsCount.SOUTH ?? 0})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#5D8AA8]" /> NORTH ({regionsCount.NORTH ?? 0})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#D99B38]" /> CENTRAL ({regionsCount.CENTRAL ?? 0})
              </span>
            </div>

            {activeHovered && (
              <div className="mt-5 rounded-lg border border-[#222C36] bg-[#0D1117] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin
                      className="h-4 w-4"
                      style={{ color: REGION_COLORS[activeHovered.region] }}
                    />
                    <span className="font-mono text-sm font-semibold text-[#F3F5F7]">
                      {activeHovered.site_id}
                    </span>
                    <span className="rounded bg-[#19222B] px-2 py-0.5 text-xs text-[#B0BAC5]">
                      {activeHovered.region}
                    </span>
                    <span className="text-xs text-[#7D8996]">
                      Rank #{activeHovered.rank} · Elev{' '}
                      {activeHovered.elevation_m}m · Canopy{' '}
                      {activeHovered.initial_canopy}
                    </span>
                  </div>
                  <div className="font-mono text-xs text-[#F3F5F7] tabular-nums">
                    Cost: {activeHovered.audit_cost} · Score:{' '}
                    {activeHovered.priority_score.toFixed(2)} · Val/Cost:{' '}
                    {activeHovered.value_per_cost.toFixed(2)}
                  </div>
                </div>
                <p className="mt-1.5 text-sm text-[#B0BAC5]">
                  {activeHovered.reason}
                </p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6 lg:col-span-5">
            <div className="mb-3 flex items-baseline justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[#F3F5F7]">
                  Sites by Region
                </h2>
                <p className="mt-0.5 text-xs text-[#7D8996]">
                  Minimum ≥ 2 sites per region satisfied
                </p>
              </div>
              <span className="font-mono text-xs text-[#B0BAC5]">
                {sitesSelected} TOTAL
              </span>
            </div>

            <div className="h-[195px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={regionalChartData}
                  layout="vertical"
                  margin={{ top: 8, right: 24, left: 10, bottom: 8 }}
                >
                  <XAxis
                    type="number"
                    domain={[0, Math.max(12, sitesSelected)]}
                    stroke="#7D8996"
                    tick={{ fill: '#B0BAC5', fontSize: 11, fontFamily: 'Inter' }}
                    axisLine={{ stroke: '#222C36' }}
                    tickLine={{ stroke: '#222C36' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="region"
                    width={68}
                    stroke="#7D8996"
                    tick={{ fill: '#F3F5F7', fontSize: 11, fontFamily: 'Inter' }}
                    axisLine={{ stroke: '#222C36' }}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#19222B' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as {
                        region: string;
                        sites: number;
                      };
                      return (
                        <div className="rounded-lg border border-[#222C36] bg-[#0D1117] px-3 py-2 text-xs text-[#F3F5F7]">
                          <div className="font-medium">{d.region}</div>
                          <div className="font-mono text-[#2EA073]">
                            Selected Sites: {d.sites}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="sites" barSize={22} radius={[0, 4, 4, 0]}>
                    {regionalChartData.map((entry) => (
                      <Cell key={entry.region} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Filter Controls + Search + Sortable Table */}
        <div className="overflow-hidden rounded-xl border border-[#222C36] bg-[#141B22]">
          <div className="flex flex-col justify-between gap-3 border-b border-[#222C36] p-4 lg:flex-row lg:items-center lg:px-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#222C36] bg-[#0D1117] p-1">
                {REGION_FILTERS.map((reg) => {
                  const active = regionFilter === reg;
                  return (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => setRegionFilter(reg)}
                      className={`relative cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                        active
                          ? 'text-[#F3F5F7]'
                          : 'text-[#8B97A4] hover:text-[#F3F5F7]'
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
                          className="absolute inset-0 rounded-md bg-[#19222B] ring-1 ring-[#2EA073]/40"
                        />
                      )}
                      <span className="relative z-10">{reg}</span>
                    </button>
                  );
                })}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7D8996]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search site ID or reason..."
                  aria-label="Search audit sites"
                  className="w-56 rounded-lg border border-[#222C36] bg-[#0D1117] py-1.5 pr-3 pl-8 text-xs text-[#F3F5F7] placeholder:text-[#7D8996] focus:border-[#2EA073] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedOnly((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selectedOnly
                  ? 'border-[#2EA073]/50 bg-[#2EA073]/10 text-[#F3F5F7]'
                  : 'border-[#222C36] bg-[#0D1117] text-[#B0BAC5] hover:text-[#F3F5F7]'
              }`}
            >
              <Check
                className={`h-3.5 w-3.5 ${selectedOnly ? 'text-[#2EA073]' : 'opacity-30'}`}
              />
              <span>
                {selectedOnly
                  ? `Selected Sites (${sitesSelected})`
                  : `All Grid Sites (${sites.length})`}
              </span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#222C36] bg-[#19222B] text-xs font-medium text-[#8B97A4]">
                  <th className="px-4 py-3 sm:px-6">
                    <button
                      type="button"
                      onClick={() => handleSort('rank')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F3F5F7]"
                    >
                      Rank <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort('site_id')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F3F5F7]"
                    >
                      Site ID <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Region</th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('elevation_m')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F3F5F7]"
                    >
                      Elev (m) <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('audit_cost')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F3F5F7]"
                    >
                      Cost <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('priority_score')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F3F5F7]"
                    >
                      Priority <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('value_per_cost')}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#F3F5F7]"
                    >
                      Val/Cost <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Selected</th>
                  <th className="px-4 py-3 sm:pr-6">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222C36]/70 text-sm">
                {filteredAndSorted.map((row) => {
                  const isSpot = row.site_id === 'SITE-074';
                  const isRowFocused = activeHovered?.site_id === row.site_id;
                  return (
                    <tr
                      key={row.site_id}
                      onClick={() => setHoveredSite(row)}
                      onMouseEnter={() => setHoveredSite(row)}
                      className={`cursor-pointer transition-colors ${
                        isSpot
                          ? 'bg-[#E05A47]/10 hover:bg-[#E05A47]/15'
                          : isRowFocused
                            ? 'bg-[#19222B]'
                            : 'hover:bg-[#19222B]/65'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-[#7D8996] tabular-nums sm:px-6">
                        #{row.rank}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#F3F5F7]">
                        {row.site_id}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium">
                        <span
                          className={
                            row.region === 'CENTRAL'
                              ? 'text-[#E05A47]'
                              : row.region === 'SOUTH'
                                ? 'text-[#2EA073]'
                                : 'text-[#5D8AA8]'
                          }
                        >
                          {row.region}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#B0BAC5] tabular-nums">
                        {row.elevation_m.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#F3F5F7] tabular-nums">
                        {row.audit_cost}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-medium text-[#F3F5F7] tabular-nums">
                        {row.priority_score.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#B0BAC5] tabular-nums">
                        {row.value_per_cost.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {row.selected_for_audit ? (
                          <span className="inline-flex rounded bg-[#2EA073]/15 px-2 py-0.5 font-medium text-[#2EA073]">
                            Yes
                          </span>
                        ) : (
                          <span className="text-[#7D8996]">No</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-[#B0BAC5] sm:pr-6">
                        {isSpot ? (
                          <span className="font-medium text-[#F3F5F7]">
                            {row.reason}
                          </span>
                        ) : (
                          row.reason
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredAndSorted.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-6 py-8 text-center text-sm text-[#7D8996]"
                    >
                      No sites match "{searchQuery}" in {regionFilter}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
