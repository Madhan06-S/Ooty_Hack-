import { useState } from 'react';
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
import { useDataset } from '../../context/DatasetContext';

const CLUSTER_COLORS = ['#B91C1C', '#B45309', '#15803D', '#0369A1', '#7C3AED'];

export function UnknownAndFusionSection() {
  const { combinedClusters, combinedUmapPoints } = useDataset();
  const [selectedClusterId, setSelectedClusterId] = useState<number | null>(null);

  if (combinedClusters.length === 0 && combinedUmapPoints.length === 0) return null;

  const activeCluster =
    combinedClusters.find((c) => c.clusterId === selectedClusterId) ??
    combinedClusters[0] ??
    null;

  return (
    <section
      id="sec-clusters"
      aria-label="Unknown Clusters"
      className="scroll-mt-24 space-y-8 border-t border-[#E5E7EB] pt-12"
    >
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#111827] sm:text-3xl">
          Unknown Clusters (UMAP + HDBSCAN)
        </h2>
        <p className="mt-1 text-[15px] text-[#4B5563]">
          Unfamiliar patterns isolated before species classification. Click any cluster on the right to inspect its observations below.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Crisp White UMAP Scatter Plot */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-semibold text-[#111827]">
              UMAP Embedding Projection ({combinedUmapPoints.length} flagged observations)
            </h3>
            <div className="flex flex-wrap gap-2">
              {combinedClusters.map((c) => (
                <span
                  key={c.clusterId}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F8F9F7] px-2.5 py-0.5 text-xs font-medium text-[#4B5563]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor:
                        CLUSTER_COLORS[Math.abs(c.clusterId) % CLUSTER_COLORS.length],
                    }}
                  />
                  <span>Cluster {c.clusterId}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 15, bottom: 10, left: 0 }}>
                <CartesianGrid stroke="#E5E7EB" strokeDasharray="3 3" />
                <XAxis type="number" dataKey="x" name="UMAP-1" stroke="#4B5563" tick={{ fontSize: 12 }} />
                <YAxis type="number" dataKey="y" name="UMAP-2" stroke="#4B5563" tick={{ fontSize: 12 }} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: 8,
                    color: '#111827',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  }}
                  formatter={(_v, _n, props) => {
                    const p = props.payload;
                    return [`Novelty ${p.noveltyScore} · Nearest: ${p.nearestKnown}`, p.id];
                  }}
                />
                <Scatter name="Observations" data={combinedUmapPoints} isAnimationActive={false}>
                  {combinedUmapPoints.map((pt) => (
                    <Cell
                      key={pt.id}
                      fill={CLUSTER_COLORS[Math.abs(pt.clusterId) % CLUSTER_COLORS.length]}
                      fillOpacity={0.9}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Simple List of Clusters */}
        <div className="space-y-3 rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm lg:col-span-5">
          <h3 className="font-display text-xl font-semibold text-[#111827]">
            Detected Clusters ({combinedClusters.length})
          </h3>
          <div className="space-y-3">
            {combinedClusters.map((c) => {
              const isSelected = activeCluster?.clusterId === c.clusterId;
              const dotColor = CLUSTER_COLORS[Math.abs(c.clusterId) % CLUSTER_COLORS.length];
              return (
                <button
                  key={c.clusterId}
                  type="button"
                  onClick={() => setSelectedClusterId(c.clusterId)}
                  className={`w-full cursor-pointer rounded-xl border p-4 text-left transition-all ${
                    isSelected
                      ? 'border-[#15803D] bg-[#F0FDF4] ring-1 ring-[#15803D]/20'
                      : 'border-[#E5E7EB] bg-[#F8F9F7] hover:border-[#D1D5DB] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-semibold text-[#111827]">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                      <span>{c.name}</span>
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[#111827] border border-[#E5E7EB]">
                      {c.count} observations
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs text-[#4B5563]">
                    <div>
                      Stability:{' '}
                      <strong className="text-[#111827]">
                        {(c.stability * 100).toFixed(0)}%
                      </strong>
                    </div>
                    <div>
                      Novelty: <strong className="text-[#B91C1C]">{c.meanNovelty}</strong>
                    </div>
                    <div className="truncate">
                      Nearest: <strong className="text-[#111827]">{c.nearestKnown}</strong>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filtered Cluster Observations Below */}
      {activeCluster && (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-4">
            <h3 className="font-display text-lg font-semibold text-[#111827]">
              Observations in {activeCluster.name}
            </h3>
            <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-medium text-[#B45309]">
              Cluster Stability: {(activeCluster.stability * 100).toFixed(0)}%
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeCluster.members.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-[#111827]">
                    {m.label}
                  </span>
                  <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-medium text-[#B91C1C]">
                    Novelty {m.noveltyScore}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#4B5563]">{m.contextNote}</p>
                <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-[#E5E7EB] pt-2.5 text-xs text-[#4B5563]">
                  <span>Nearest: {m.nearestKnown}</span>
                  <span>Similarity: {m.similarityScore}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
