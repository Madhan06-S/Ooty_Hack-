import { useMemo, useState } from 'react';
import { ArrowUpDown, Search } from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';
import type { HumanReviewStatus } from '../../types/platform';

type SortKey = 'rank' | 'site_id' | 'region' | 'elevation_m' | 'audit_cost' | 'priority_score';

const REVIEW_OPTIONS: Array<{ value: HumanReviewStatus; label: string }> = [
  { value: 'Needs Review', label: 'Needs Review' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'Audit Scheduled', label: 'Audit Scheduled' },
];

export function MapAuditAndReviewSection() {
  const { dataset, expertReviews, setReviewStatus } = useDataset();
  const [regionFilter, setRegionFilter] = useState<'ALL' | 'NORTH' | 'CENTRAL' | 'SOUTH'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [sortAsc, setSortAsc] = useState(true);

  const auditSites = dataset?.auditSites ?? [];

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = auditSites.filter((s) => {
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
  }, [auditSites, regionFilter, searchQuery, sortKey, sortAsc]);

  if (!dataset || auditSites.length === 0) return null;

  const { budgetUsed, budgetLimit, sitesSelected, regions } = dataset.summary;
  const totalSelected = Math.max(1, regions.NORTH + regions.CENTRAL + regions.SOUTH);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(key === 'rank' || key === 'site_id' || key === 'region');
    }
  };

  return (
    <section
      id="sec-audit"
      aria-label="Field Audit Plan"
      className="scroll-mt-24 space-y-6 border-t border-[#E5E7EB] pt-12 pb-12"
    >
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#111827] sm:text-3xl">
          Field Audit Plan
        </h2>
        <p className="mt-1 text-[15px] text-[#4B5563]">
          Resource-constrained field verification schedule ({sitesSelected} sites selected within {budgetUsed}/{budgetLimit} budget units).
        </p>
      </div>

      {/* Horizontal Budget & Regional Split Bar */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[#4B5563]">
              Audit Budget Used:{' '}
              <strong className="text-[#111827]">
                {budgetUsed} / {budgetLimit} units
              </strong>{' '}
              ({sitesSelected} sites selected)
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-[#15803D]">
              NORTH: {regions.NORTH}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-[#B45309]">
              CENTRAL: {regions.CENTRAL}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-[#111827]">
              SOUTH: {regions.SOUTH}
            </span>
          </div>
        </div>

        <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[#F3F4F6]">
          <div
            className="h-full bg-[#15803D]"
            style={{ width: `${(regions.NORTH / totalSelected) * 100}%` }}
            title={`NORTH: ${regions.NORTH} sites`}
          />
          <div
            className="h-full bg-[#D97706]"
            style={{ width: `${(regions.CENTRAL / totalSelected) * 100}%` }}
            title={`CENTRAL: ${regions.CENTRAL} sites`}
          />
          <div
            className="h-full bg-[#374151]"
            style={{ width: `${(regions.SOUTH / totalSelected) * 100}%` }}
            title={`SOUTH: ${regions.SOUTH} sites`}
          />
        </div>
      </div>

      {/* Single Clean Full-Width Sortable Audit Table */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] p-5">
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'NORTH', 'CENTRAL', 'SOUTH'] as const).map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegionFilter(reg)}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  regionFilter === reg
                    ? 'bg-[#15803D] text-white'
                    : 'border border-[#E5E7EB] bg-[#F8F9F7] text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {reg}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="search"
              placeholder="Search site ID or reason..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] py-2 pr-3 pl-9 text-sm text-[#111827] focus:border-[#15803D] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="max-h-[560px] overflow-auto">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead className="sticky top-0 z-10 border-b border-[#E5E7EB] bg-[#F8F9F7] text-xs font-semibold text-[#4B5563] uppercase">
              <tr>
                {(
                  [
                    ['rank', 'Rank'],
                    ['site_id', 'Site ID'],
                    ['region', 'Region'],
                    ['elevation_m', 'Elevation'],
                    ['audit_cost', 'Cost'],
                    ['priority_score', 'Priority Score'],
                  ] as Array<[SortKey, string]>
                ).map(([key, label]) => (
                  <th key={key} className="px-4 py-3.5">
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
                <th className="px-4 py-3.5">Reason</th>
                <th className="px-4 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filteredAndSorted.map((site) => {
                const isLoss = site.reason.toLowerCase().includes('loss');
                const saved = expertReviews[site.site_id];
                const currentStatus: HumanReviewStatus =
                  saved === 'Confirmed' || saved === 'Audit Scheduled' || saved === 'Needs Review'
                    ? saved
                    : site.selected_for_audit
                      ? 'Audit Scheduled'
                      : 'Needs Review';

                return (
                  <tr
                    key={site.site_id}
                    className={`transition-colors hover:bg-[#F8F9F7] ${
                      isLoss ? 'bg-[#FEF2F2]/60' : ''
                    }`}
                  >
                    <td className="px-4 py-3.5 font-mono text-sm font-semibold text-[#111827]">
                      #{site.rank}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-sm font-semibold text-[#111827]">
                      {site.site_id}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-[#4B5563]">{site.region}</td>
                    <td className="px-4 py-3.5 font-mono text-sm text-[#4B5563]">
                      {site.elevation_m} m
                    </td>
                    <td className="px-4 py-3.5 font-mono text-sm text-[#4B5563]">
                      {site.audit_cost}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-sm font-semibold text-[#15803D]">
                      {site.priority_score.toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-sm">
                      <span
                        className={
                          isLoss ? 'font-medium text-[#B91C1C]' : 'text-[#4B5563]'
                        }
                      >
                        {site.reason}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Audit review status for ${site.site_id}`}
                        value={currentStatus}
                        onChange={(e) =>
                          setReviewStatus(site.site_id, e.target.value as HumanReviewStatus)
                        }
                        className="rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111827] focus:border-[#15803D] focus:outline-none"
                      >
                        {REVIEW_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
