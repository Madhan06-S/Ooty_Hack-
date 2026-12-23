import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../components/EmptyState';
import { useDataset } from '../context/DatasetContext';

function maskCoord(val: number | null, mask: boolean): string {
  if (val === null) return 'Hidden';
  return mask ? `${val.toFixed(1)}° (Masked)` : `${val.toFixed(4)}°`;
}

export function BiodiversityMapPage() {
  const { status, dataset, settings, updateSettings } = useDataset();
  const [regionFilter, setRegionFilter] = useState<'ALL' | 'NORTH' | 'CENTRAL' | 'SOUTH'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [speciesFilter, setSpeciesFilter] = useState<string>('ALL');
  const [showHeatmapDensity, setShowHeatmapDensity] = useState(true);

  const obs = dataset?.mapObservations ?? [];

  const uniqueSpecies = useMemo(
    () => Array.from(new Set(obs.map((o) => o.speciesId))).sort(),
    [obs]
  );

  const filtered = useMemo(
    () =>
      obs.filter((o) => {
        if (regionFilter !== 'ALL' && o.region !== regionFilter) return false;
        if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
        if (speciesFilter !== 'ALL' && o.speciesId !== speciesFilter) return false;
        return true;
      }),
    [obs, regionFilter, statusFilter, speciesFilter]
  );

  if (status === 'AWAITING_UPLOAD' || !dataset || obs.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Biodiversity Map
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Geographic and regional species distribution, observation density, unknown locations, and wildlife coordinate masking.
          </p>
        </div>
        <EmptyState
          highlights={[
            'Strict Real Lat/Lon Check',
            'Coordinate Privacy Masking',
            'Region / Species / Status Filters',
            'Density Heatmap Summary',
          ]}
          description="No spatial records uploaded yet. Upload a dataset folder (or unified manifest with lat/lon columns) to inspect site locations and regional biodiversity density."
        />
      </div>
    );
  }

  const realCoordPoints = dataset.hasRealCoordinates
    ? filtered
        .filter((o) => o.lat !== null && o.lon !== null)
        .map((o) => ({
          ...o,
          plotLon: settings.maskCoordinates ? Number(o.lon!.toFixed(1)) : o.lon!,
          plotLat: settings.maskCoordinates ? Number(o.lat!.toFixed(1)) : o.lat!,
        }))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Biodiversity Map
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            {dataset.hasRealCoordinates
              ? 'Plotting exact coordinates provided by uploaded dataset.'
              : 'Uploaded dataset omits lat/lon columns — plotting privacy-safe regional transects by elevation_m (no coordinates fabricated).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#252E29] bg-[#131815] px-3 py-1.5 text-xs text-[#F2EFE9]">
            <input
              type="checkbox"
              checked={settings.maskCoordinates}
              onChange={(e) => updateSettings({ maskCoordinates: e.target.checked })}
            />
            <span>Mask Sensitive Coordinates</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#252E29] bg-[#131815] px-3 py-1.5 text-xs text-[#F2EFE9]">
            <input
              type="checkbox"
              checked={showHeatmapDensity}
              onChange={(e) => setShowHeatmapDensity(e.target.checked)}
            />
            <span>Density Heatmap Grid</span>
          </label>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#252E29] bg-[#131815] p-4">
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'NORTH', 'CENTRAL', 'SOUTH'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegionFilter(r)}
              className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                regionFilter === r
                  ? 'bg-[#4E8C6E] text-[#0B0E0C]'
                  : 'border border-[#252E29] bg-[#0B0E0C] text-[#B4BBB6] hover:text-[#F2EFE9]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-[#252E29] bg-[#0B0E0C] px-3 py-1 text-xs text-[#F2EFE9]"
        >
          <option value="ALL">All Statuses</option>
          <option value="KNOWN_SPECIES">Known / Monitored</option>
          <option value="UNKNOWN_CANDIDATE">Audit / Unknown Priority</option>
          <option value="GENUINE_LOSS">Genuine Loss</option>
          <option value="GENUINE_GAIN">Genuine Gain</option>
        </select>

        <select
          aria-label="Filter by species"
          value={speciesFilter}
          onChange={(e) => setSpeciesFilter(e.target.value)}
          className="rounded-md border border-[#252E29] bg-[#0B0E0C] px-3 py-1 text-xs text-[#F2EFE9]"
        >
          <option value="ALL">All Species ({uniqueSpecies.length})</option>
          {uniqueSpecies.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <span className="ml-auto font-mono text-xs text-[#8E9791]">
          Showing {filtered.length} / {obs.length} sites
        </span>
      </div>

      {/* Real Coordinate Scatter OR Elevation/Region Schematic */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
              {dataset.hasRealCoordinates
                ? 'Geographic Species Distribution (Lat / Lon)'
                : 'Regional Transect Elevation View (No GPS Coordinates in Source)'}
            </h2>
            <div className="flex flex-wrap gap-3 font-mono text-[11px] text-[#B4BBB6]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#4E8C6E]" />
                Monitored
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C89B3C]" />
                Audit / Unknown
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C84B31]" />
                Genuine Loss
              </span>
            </div>
          </div>

          <div className="mt-4 h-80 w-full">
            {dataset.hasRealCoordinates && realCoordPoints.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart>
                  <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                  <XAxis type="number" dataKey="plotLon" name="Longitude" stroke="#B4BBB6" />
                  <YAxis type="number" dataKey="plotLat" name="Latitude" stroke="#B4BBB6" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B0E0C',
                      borderColor: '#252E29',
                      borderRadius: 8,
                      color: '#F2EFE9',
                    }}
                    formatter={(_v, _n, p) => [
                      `${p.payload.speciesId} · ${p.payload.status}`,
                      p.payload.siteId,
                    ]}
                  />
                  <Scatter data={realCoordPoints} name="Observations" isAnimationActive={false}>
                    {realCoordPoints.map((pt) => (
                      <Cell
                        key={pt.id}
                        fill={
                          pt.status === 'GENUINE_LOSS'
                            ? '#C84B31'
                            : pt.status === 'UNKNOWN_CANDIDATE'
                              ? '#C89B3C'
                              : '#4E8C6E'
                        }
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart>
                  <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="idx"
                    name="Site Index"
                    stroke="#B4BBB6"
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="elevationM"
                    name="Elevation (m)"
                    unit="m"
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
                    data={filtered.map((o, idx) => ({ ...o, idx: idx + 1 }))}
                    name="Sites"
                    isAnimationActive={false}
                  >
                    {filtered.map((o) => (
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
            )}
          </div>
        </div>

        {/* Regional Density Heatmap Grid */}
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-4">
          <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
            Regional Density Summary
          </h2>
          {showHeatmapDensity && (
            <div className="mt-4 space-y-3">
              {(['SOUTH', 'NORTH', 'CENTRAL'] as const).map((reg) => {
                const regItems = filtered.filter((o) => o.region === reg);
                const flagged = regItems.filter(
                  (o) => o.status === 'GENUINE_LOSS' || o.status === 'UNKNOWN_CANDIDATE'
                ).length;
                const intensity = Math.min(1, regItems.length / Math.max(obs.length * 0.4, 1));
                return (
                  <div
                    key={reg}
                    className="rounded-lg border border-[#252E29] p-4"
                    style={{ backgroundColor: `rgba(78, 140, 110, ${0.06 + intensity * 0.2})` }}
                  >
                    <div className="flex justify-between font-mono text-xs">
                      <span className="font-semibold text-[#F2EFE9]">{reg}</span>
                      <span className="text-[#B4BBB6]">{regItems.length} sites</span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0B0E0C]">
                      <div
                        className="h-full bg-[#4E8C6E]"
                        style={{
                          width: `${Math.min(100, (regItems.length / Math.max(filtered.length, 1)) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="mt-2 text-xs text-[#C89B3C]">
                      {flagged} flagged / high-priority locations
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-5 border-t border-[#252E29] pt-4 text-xs text-[#8E9791]">
            Sample Coordinate Policy:{' '}
            {dataset.hasRealCoordinates
              ? maskCoord(filtered[0]?.lat ?? null, settings.maskCoordinates)
              : 'Protected — no raw GPS columns present in source.'}
          </div>
        </div>
      </div>
    </div>
  );
}
