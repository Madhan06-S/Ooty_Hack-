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

const CLUSTER_COLORS = ['#15803D', '#2C4E32', '#B45309', '#B91C1C', '#0369A1'];

export function UnknownAndFusionSection() {
  const { combinedClusters, combinedUmapPoints } = useDataset();
  const [selectedClusterId, setSelectedClusterId] = useState<number | null>(null);

  if (combinedClusters.length === 0 && combinedUmapPoints.length === 0) return null;

  const activeCluster =
    combinedClusters.find((c) => c.clusterId === selectedClusterId) ??
    combinedClusters[0] ??
    null;

  return (
    <section id="clusters" aria-label="Unknown Discovery and Clusters" className="scroll-mt-20 space-y-6">
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left 7 Cols: UMAP Scatter Plot */}
        <article className="flex flex-col gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)] lg:col-span-7">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-[18px] font-semibold text-[#111827]">
                Unknown Discovery (UMAP)
              </h2>
              <p className="text-[13px] text-[#4B5563]">
                Unfamiliar embeddings projected into 2D latent space ({combinedUmapPoints.length} flagged)
              </p>
            </div>
            <span className="rounded-full bg-[#E8F4E5] px-2.5 py-0.5 text-[12px] font-medium text-[#003916]">
              {combinedClusters.length} Stable Clusters
            </span>
          </header>

          <div className="h-64 w-full rounded-lg border border-[#E5E7EB] bg-white p-3">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
                <CartesianGrid stroke="#F3F4F6" />
                <XAxis type="number" dataKey="x" name="UMAP-1" stroke="#4B5563" tick={{ fontSize: 11 }} />
                <YAxis type="number" dataKey="y" name="UMAP-2" stroke="#4B5563" tick={{ fontSize: 11 }} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: 8,
                    color: '#111827',
                    boxShadow: '0 4px 12px rgba(17,24,39,0.08)',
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
                      fillOpacity={0.82}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </article>

        {/* Right 5 Cols: Cluster Summary List */}
        <article className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)] lg:col-span-5">
          <header>
            <h2 className="text-[18px] font-semibold text-[#111827]">Cluster Summary</h2>
            <p className="text-[13px] text-[#4B5563]">
              HDBSCAN stability &amp; novelty score across unknown groupings
            </p>
          </header>

          <div className="flex flex-col divide-y divide-[#E5E7EB] overflow-hidden rounded-lg border border-[#E5E7EB]">
            {combinedClusters.map((c) => {
              const isSelected = activeCluster?.clusterId === c.clusterId;
              const dotColor = CLUSTER_COLORS[Math.abs(c.clusterId) % CLUSTER_COLORS.length];
              return (
                <button
                  key={c.clusterId}
                  type="button"
                  onClick={() => setSelectedClusterId(c.clusterId)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-4 p-4 text-left transition-colors duration-150 ${
                    isSelected ? 'bg-[#E8F4E5]/45' : 'bg-white hover:bg-[#F8F9F7]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: dotColor }}
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-semibold text-[#111827]">
                        {c.name}
                      </div>
                      <div className="truncate text-[12px] text-[#4B5563]">
                        {c.count} observations · Novelty {c.meanNovelty} · Nearest: {c.nearestKnown}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[18px] font-semibold text-[#15803D] tabular-nums">
                      {(c.stability * 100).toFixed(0)}%
                    </div>
                    <div className="text-[11px] font-medium text-[#4B5563]">Stability</div>
                  </div>
                </button>
              );
            })}
          </div>

          <p className="text-[13px] text-[#4B5563]">
            Click any cluster row above to inspect individual site/media candidates below.
          </p>
        </article>
      </div>

      {/* Filtered Cluster Members Below */}
      {activeCluster && (
        <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3.5">
            <h3 className="text-[15px] font-semibold text-[#111827]">
              {activeCluster.name} — Filtered Observations ({activeCluster.members.length})
            </h3>
            <span className="rounded-full bg-[#FFEDE5] px-2.5 py-0.5 text-[12px] font-medium text-[#532200]">
              Stability {(activeCluster.stability * 100).toFixed(0)}% · Mean Novelty {activeCluster.meanNovelty}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeCluster.members.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[13px] font-semibold text-[#111827]">
                    {m.label}
                  </span>
                  <span className="rounded-full bg-[#FFEDEA] px-2 py-0.5 text-[11px] font-medium text-[#690005]">
                    Nov {m.noveltyScore}
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-[#4B5563]">{m.contextNote}</p>
                <div className="mt-3 flex justify-between border-t border-[#E5E7EB] pt-2 text-[12px] text-[#4B5563]">
                  <span>Nearest: {m.nearestKnown}</span>
                  <span>Sim {m.similarityScore}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
