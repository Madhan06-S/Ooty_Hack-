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
import { EmptyState } from '../components/EmptyState';
import { useDataset } from '../context/DatasetContext';

const CLUSTER_COLORS = ['#C84B31', '#C89B3C', '#4E8C6E', '#7AA692', '#D97B66'];

export function UnknownDiscoveryPage() {
  const { status, combinedClusters, combinedUmapPoints, audioItems, imageItems } =
    useDataset();
  const [selectedClusterId, setSelectedClusterId] = useState<number | null>(null);

  if (status === 'AWAITING_UPLOAD') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Unknown Biological Discovery
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Open-set Mahalanobis gating + UMAP/HDBSCAN clustering isolates unfamiliar species patterns instead of forcing wrong known labels.
          </p>
        </div>
        <EmptyState description="No dataset uploaded yet. Upload a dataset or audio/image batch to inspect unknown observations, UMAP projections, HDBSCAN clusters, and novelty scores." />
      </div>
    );
  }

  const totalUnknown = combinedClusters.reduce((s, c) => s + c.count, 0);
  const activeCluster =
    combinedClusters.find((c) => c.clusterId === selectedClusterId) ??
    combinedClusters[0] ??
    null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
          Unknown Biological Discovery
        </h1>
        <p className="mt-1 text-[15px] text-[#B4BBB6]">
          Click any HDBSCAN cluster to inspect its nearest known species, novelty scores, stability, and original uploaded evidence.
        </p>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#C84B31]/40 bg-[#131815] p-5">
          <div className="text-[13px] text-[#8E9791]">Unknown / Flagged Observations</div>
          <div className="font-display mt-1 text-3xl font-semibold text-[#C84B31] tabular-nums">
            {totalUnknown}
          </div>
          <div className="mt-1 text-xs text-[#B4BBB6]">Audio, visual &amp; uncertain site patterns</div>
        </div>
        <div className="rounded-xl border border-[#C89B3C]/40 bg-[#131815] p-5">
          <div className="text-[13px] text-[#8E9791]">HDBSCAN Clusters Formed</div>
          <div className="font-display mt-1 text-3xl font-semibold text-[#C89B3C] tabular-nums">
            {combinedClusters.length}
          </div>
          <div className="mt-1 text-xs text-[#B4BBB6]">Click a cluster card below to drill down</div>
        </div>
        <div className="rounded-xl border border-[#4E8C6E]/40 bg-[#131815] p-5">
          <div className="text-[13px] text-[#8E9791]">UMAP Points Projected</div>
          <div className="font-display mt-1 text-3xl font-semibold text-[#4E8C6E] tabular-nums">
            {combinedUmapPoints.length}
          </div>
          <div className="mt-1 text-xs text-[#B4BBB6]">Computed strictly from active upload</div>
        </div>
      </div>

      {/* UMAP Embedding Plot + Cluster Selector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-7">
          <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
            UMAP Embedding &amp; Cluster Projection
          </h2>
          <p className="mt-1 text-[14px] text-[#B4BBB6]">
            Each marker represents an uploaded observation projected into 2D semantic/acoustic space.
          </p>

          {combinedUmapPoints.length === 0 ? (
            <div className="mt-6 flex h-72 items-center justify-center rounded-lg border border-dashed border-[#252E29] bg-[#0B0E0C] text-sm text-[#8E9791]">
              No embedding points generated for the current upload.
            </div>
          ) : (
            <div className="mt-4 h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 15, bottom: 10, left: 0 }}>
                  <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                  <XAxis type="number" dataKey="x" name="UMAP-1" stroke="#8E9791" tick={{ fontSize: 12 }} />
                  <YAxis type="number" dataKey="y" name="UMAP-2" stroke="#8E9791" tick={{ fontSize: 12 }} />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    contentStyle={{
                      backgroundColor: '#0B0E0C',
                      borderColor: '#252E29',
                      color: '#F2EFE9',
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
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-5">
          <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
            Discovered Biological Clusters
          </h2>
          {combinedClusters.length === 0 ? (
            <p className="text-[14px] text-[#8E9791]">
              No unknown clusters found in the active dataset.
            </p>
          ) : (
            <div className="space-y-2.5">
              {combinedClusters.map((c) => {
                const isSel = activeCluster?.clusterId === c.clusterId;
                return (
                  <button
                    key={c.clusterId}
                    type="button"
                    onClick={() => setSelectedClusterId(c.clusterId)}
                    className={`w-full cursor-pointer rounded-lg border p-4 text-left transition-colors ${
                      isSel
                        ? 'border-[#C84B31] bg-[#19201C]'
                        : 'border-[#252E29] bg-[#0B0E0C] hover:border-[#C89B3C]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold text-[#F2EFE9]">
                        {c.name}
                      </span>
                      <span className="rounded bg-[#252E29] px-2 py-0.5 font-mono text-xs text-[#F2EFE9]">
                        {c.count} obs
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-xs text-[#B4BBB6]">
                      <div>Stability: {(c.stability * 100).toFixed(0)}%</div>
                      <div>Novelty: {c.meanNovelty}</div>
                      <div className="truncate">Nearest: {c.nearestKnown}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Selected Cluster Member Inspection */}
      {activeCluster && (
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#252E29] pb-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F2EFE9]">
                Inspecting {activeCluster.name}
              </h2>
              <p className="mt-1 text-[14px] text-[#B4BBB6]">
                Nearest known species, similarity vs. novelty scores, biological confidence, and original uploaded media.
              </p>
            </div>
            <span className="font-mono text-xs text-[#C89B3C]">
              Cluster Stability: {(activeCluster.stability * 100).toFixed(0)}%
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {activeCluster.members.map((m) => {
              const aud = m.audioId ? audioItems.find((a) => a.id === m.audioId) : null;
              const img = m.imageId ? imageItems.find((i) => i.id === m.imageId) : null;
              return (
                <div
                  key={m.id}
                  className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-[#F2EFE9]">{m.label}</span>
                    <span className="rounded bg-[#C84B31]/20 px-2 py-0.5 font-mono text-xs text-[#C84B31]">
                      {m.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#8E9791]">{m.contextNote}</p>

                  <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-[#252E29] pt-3 font-mono text-xs">
                    <div>
                      <dt className="text-[#8E9791]">Nearest Known</dt>
                      <dd className="text-[#F2EFE9]">{m.nearestKnown}</dd>
                    </div>
                    <div>
                      <dt className="text-[#8E9791]">Similarity Score</dt>
                      <dd className="text-[#4E8C6E]">{m.similarityScore}</dd>
                    </div>
                    <div>
                      <dt className="text-[#8E9791]">Novelty Score</dt>
                      <dd className="text-[#C84B31]">{m.noveltyScore}</dd>
                    </div>
                    <div>
                      <dt className="text-[#8E9791]">Bio Confidence</dt>
                      <dd className="text-[#C89B3C]">{m.biologicalConfidence}</dd>
                    </div>
                  </dl>

                  {aud && <audio controls src={aud.url} className="mt-3 h-9 w-full" />}
                  {img && (
                    <img
                      src={img.previewUrl}
                      alt={img.filename}
                      className="mt-3 h-32 w-full rounded object-cover"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
