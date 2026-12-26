import { useMemo, useState } from 'react';
import { ArrowUpDown, Search } from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';
import type { HumanReviewStatus } from '../../types/platform';

type SortKey = 'rank' | 'site_id' | 'region' | 'elevation_m' | 'audit_cost' | 'priority_score';

const STATUS_CHOICES: Array<{ value: HumanReviewStatus; label: string }> = [
  { value: 'Team Dispatched', label: 'Team Dispatched' },
  { value: 'Pending Audit', label: 'Pending Audit' },
  { value: 'Verified', label: 'Verified' },
];

export function MapAuditAndReviewSection() {
  const { dataset, expertReviews, setReviewStatus } = useDataset();
  const [regionFilter, setRegionFilter] = useState<'ALL' | 'NORTH' | 'CENTRAL' | 'SOUTH'>('ALL');
  const target=new URLSearchParams(location.hash.split('?')[1]).get('site')??'';
  const [plannedOnly,setPlannedOnly]=useState(!target);
  const [searchQuery, setSearchQuery] = useState(target);
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [sortAsc, setSortAsc] = useState(true);

  const auditSites = dataset?.auditSites ?? [];

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = auditSites.filter((s) => {
      if (plannedOnly && !s.selected_for_audit) return false;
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

    return [...list].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortAsc ? av - bv : bv - av;
      }
      return sortAsc
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [auditSites, plannedOnly, regionFilter, searchQuery, sortKey, sortAsc]);

  if (!dataset || auditSites.length === 0) return null;

  const { budgetUsed, budgetLimit, sitesSelected, regions } = dataset.summary;
  const remainingUnits = Math.max(0, budgetLimit - budgetUsed);
  const budgetPct = Math.min(100, (budgetUsed / Math.max(budgetLimit, 1)) * 100);
  const regionEntries: Array<{ name: string; count: number; color: string }> = [
    { name: 'NORTH', count: regions.NORTH, color: '#15803D' },
    { name: 'CENTRAL', count: regions.CENTRAL, color: '#2C4E32' },
    { name: 'SOUTH', count: regions.SOUTH, color: '#B45309' },
  ];
  const maxRegionCount = Math.max(1, ...regionEntries.map((r) => r.count));

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(key === 'rank' || key === 'site_id' || key === 'region');
    }
  };

  return (
    <section id="field-results" aria-label="Field Audit Plan" className="scroll-mt-20 flex flex-col gap-6">
      {/* Top 5 + 7 Split: Budget Progress Bar + Regional Allocation */}
      <div className={dataset.pairs?.length?"hidden":"grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12"}>
        <article className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)] lg:col-span-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[18px] font-semibold text-[#111827]">Field Audit Budget</h2>
              <p className="text-[13px] text-[#4B5563]">
                Site allocation under {budgetLimit}-unit cap
              </p>
            </div>
            <span className="text-[18px] font-semibold text-[#15803D] tabular-nums">
              {budgetUsed} / {budgetLimit} units
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <div className="h-3 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
              <div
                className="h-full rounded-full bg-[#15803D]"
                style={{ width: `${budgetPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[12px] text-[#4B5563] tabular-nums">
              <span>
                {budgetPct.toFixed(0)}% allocated across {sitesSelected} priority forest sites
              </span>
              <span>{remainingUnits} units remaining</span>
            </div>
          </div>
        </article>

        <article className="flex flex-col gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)] lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[18px] font-semibold text-[#111827]">
              Selected Sites by Region
            </h2>
            <span className="text-[12px] font-medium text-[#4B5563] tabular-nums">
              {sitesSelected} sites assigned
            </span>
          </div>

          <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-3">
            {regionEntries.map((reg) => (
              <div key={reg.name} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[12px] font-medium">
                  <span className="text-[#111827]">{reg.name}</span>
                  <span className="text-[#4B5563] tabular-nums">{reg.count} sites</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(reg.count / maxRegionCount) * 100}%`,
                      backgroundColor: reg.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>

      {/* Full-Width Interactive Audit Table */}
      <article className="flex flex-col gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)]">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-semibold text-[#111827]">
              Field visit priorities
            </h2>
            <p className="text-[13px] text-[#4B5563]">
              Select a site ID to inspect its survey evidence.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'NORTH', 'CENTRAL', 'SOUTH'] as const).map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    regionFilter === reg
                      ? 'bg-[#15803D] text-white'
                      : 'border border-[#E5E7EB] bg-[#F8F9F7] text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {reg}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={plannedOnly} onChange={e=>setPlannedOnly(e.target.checked)}/>Selected only</label>
            <div className="relative w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6E7887]" />
              <input
                type="search"
                placeholder="Search site ID or reason..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-md border border-[#E5E7EB] bg-[#F8F9F7] py-1.5 pr-3 pl-8 text-[13px] text-[#111827] focus:border-[#15803D] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </header>

        <div className="max-h-[540px] w-full overflow-auto rounded-lg border border-[#E5E7EB]">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-[#E5E7EB] bg-[#F8F9F7]">
              <tr>
                {(
                  [
                    ['rank', 'Rank', 'left'],
                    ['site_id', 'Site ID', 'left'],
                    ['region', 'Region', 'left'],
                    ['elevation_m', 'Elevation', 'right'],
                    ['audit_cost', 'Cost', 'right'],
                    ['priority_score', 'Priority Score', 'right'],
                  ] as Array<[SortKey, string, 'left' | 'right']>
                ).map(([key, label, align]) => (
                  <th
                    key={key}
                    className={`px-4 py-3 text-[12px] font-medium tracking-[0.2px] text-[#4B5563] uppercase ${
                      align === 'right' ? 'text-right' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(key)}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#111827]"
                    >
                      <span>{label}</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                ))}
                <th className="px-4 py-3 text-[12px] font-medium tracking-[0.2px] text-[#4B5563] uppercase">
                  Reason
                </th>
                <th className="px-4 py-3 text-[12px] font-medium tracking-[0.2px] text-[#4B5563] uppercase">
                  Review Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filteredAndSorted.map((site) => {
                const isLoss = site.reason.toLowerCase().includes('loss');
                const saved = expertReviews[dataset.slug + ':' + site.site_id];
                const currentStatus: HumanReviewStatus =
                  saved === 'Team Dispatched' || saved === 'Pending Audit' || saved === 'Verified'
                    ? saved
                    : 'Pending Audit';

                return (
                  <tr key={site.site_id} className="transition-colors duration-150 hover:bg-[#F8F9F7]">
                    <td className="px-4 py-3.5 text-[13px] font-medium whitespace-nowrap text-[#111827] tabular-nums">
                      #{String(site.rank).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[12px] font-medium whitespace-nowrap text-[#111827]">
                      {dataset.pairs?<a className="site-link" href={'#evidence?site='+encodeURIComponent(site.site_id)}>{site.site_id} ↗</a>:site.site_id}{!site.selected_for_audit && <small className="block">Deferred</small>}
                    </td>
                    <td className="px-4 py-3.5 text-[14px] whitespace-nowrap text-[#111827]">{site.region}</td>
                    <td className="px-4 py-3.5 text-right text-[14px] whitespace-nowrap text-[#4B5563] tabular-nums">
                      {site.elevation_m} m
                    </td>
                    <td className="px-4 py-3.5 text-right text-[14px] whitespace-nowrap text-[#111827] tabular-nums">
                      {site.audit_cost} units
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right text-[13px] font-semibold whitespace-nowrap tabular-nums ${
                        isLoss
                          ? 'text-[#B91C1C]'
                          : site.selected_for_audit
                            ? 'text-[#15803D]'
                            : 'text-[#4B5563]'
                      }`}
                    >
                      {site.priority_score.toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-[#4B5563]">{site.reason}</td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Review Status for ${site.site_id}`}
                        value={currentStatus}
                        onChange={(e) =>
                          setReviewStatus(dataset.slug + ':' + site.site_id, e.target.value as HumanReviewStatus)
                        }
                        className="rounded-md border border-[#E5E7EB] bg-white py-1.5 pr-7 pl-2.5 text-[12px] font-medium text-[#111827] focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] focus:outline-none"
                      >
                        {STATUS_CHOICES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
              {!filteredAndSorted.length && <tr><td colSpan={8} className="p-8 text-center">No matching sites. Clear your search or change filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
