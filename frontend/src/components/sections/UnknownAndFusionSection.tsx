import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDataset } from '../../context/DatasetContext';

const CLUSTER_COLORS = ['#C84B31', '#C89B3C', '#4E8C6E', '#6EA8B8', '#D97B66', '#9C8CC8', '#7AA692'];

export function UnknownAndFusionSection() {
  const { dataset, combinedClusters, combinedUmapPoints, audioItems, imageItems } =
    useDataset();
  const [selectedClusterId, setSelectedClusterId] = useState<number | null>(null);
  const [fusionFilter, setFusionFilter] = useState<
    'ALL' | 'AGREE' | 'DISAGREE' | 'MISSING_MODALITY'
  >('ALL');

  const records = dataset?.fusionRecords ?? [];
  const activeCluster =
    combinedClusters.find((c) => c.clusterId === selectedClusterId) ??
    combinedClusters[0] ??
    null;

  const fusionCounts = useMemo(
    () => ({
      total: records.length,
      agree: records.filter((r) => r.agreement === 'AGREE').length,
      disagree: records.filter((r) => r.agreement === 'DISAGREE').length,
      missing: records.filter((r) => r.agreement === 'MISSING_MODALITY').length,
    }),
    [records]
  );

  const visibleFusion = useMemo(() => {
    const base =
      fusionFilter === 'ALL'
        ? records
        : records.filter((r) => r.agreement === fusionFilter);
    return base.slice(0, 9);
  }, [records, fusionFilter]);

  const fusionChartData = records.slice(0, 10).map((r) => ({
    label: `${r.siteId.replace('SITE-', 'S')}·${r.speciesId}`,
    audio: r.audioConfidence !== null ? Number((r.audioConfidence * 100).toFixed(1)) : 0,
    image: r.imageConfidence !== null ? Number((r.imageConfidence * 100).toFixed(1)) : 0,
    ecology: Number((r.ecologyScore * 100).toFixed(1)),
    fusion: Number((r.fusionConfidence * 100).toFixed(1)),
  }));

  if (combinedClusters.length === 0 && records.length === 0) return null;

  return (
    <section
      id="sec-discoveries"
      aria-label="Unknown Biological Discovery and Evidence Fusion"
      className="scroll-mt-20 space-y-6 border-t border-[#252E29] pt-10"
    >
      <div>
        <div className="font-mono text-xs tracking-widest text-[#8E9791] uppercase">
          03 / Unknown Discovery &amp; Evidence Fusion
        </div>
        <h2 className="font-display mt-1 text-2xl font-semibold text-[#F2EFE9] sm:text-3xl">
          Unfamiliar Patterns, UMAP Clusters &amp; Sensor Agreement
        </h2>
      </div>

      {/* UMAP + HDBSCAN Cluster Selector */}
      {(combinedUmapPoints.length > 0 || combinedClusters.length > 0) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
                  UMAP Manifold &amp; HDBSCAN Clusters ({combinedUmapPoints.length} pts)
                </h3>
                <p className="mt-1 text-sm text-[#B4BBB6]">
                  2D semantic and acoustic projection isolating unfamiliar observations.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {combinedClusters.map((c) => (
                  <span
                    key={c.clusterId}
                    className="inline-flex items-center gap-1.5 rounded border border-[#252E29] bg-[#0B0E0C] px-2 py-0.5 font-mono text-[11px] text-[#B4BBB6]"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor:
                          CLUSTER_COLORS[Math.abs(c.clusterId) % CLUSTER_COLORS.length],
                      }}
                    />
                    <span>C{c.clusterId}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 15, bottom: 10, left: 0 }}>
                  <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                  <XAxis type="number" dataKey="x" name="UMAP-1" stroke="#8E9791" tick={{ fontSize: 11 }} />
                  <YAxis type="number" dataKey="y" name="UMAP-2" stroke="#8E9791" tick={{ fontSize: 11 }} />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    contentStyle={{
                      backgroundColor: '#0B0E0C',
                      borderColor: '#252E29',
                      borderRadius: 8,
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
                        fillOpacity={0.92}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-5">
            <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
              Cluster Drill-Down ({combinedClusters.length})
            </h3>
            <div className="space-y-2.5">
              {combinedClusters.map((c) => {
                const isSel = activeCluster?.clusterId === c.clusterId;
                const dotColor = CLUSTER_COLORS[Math.abs(c.clusterId) % CLUSTER_COLORS.length];
                return (
                  <button
                    key={c.clusterId}
                    type="button"
                    onClick={() => setSelectedClusterId(c.clusterId)}
                    className={`w-full cursor-pointer rounded-lg border p-3.5 text-left transition-colors ${
                      isSel
                        ? 'border-[#C84B31] bg-[#19201C]'
                        : 'border-[#252E29] bg-[#0B0E0C] hover:border-[#C89B3C]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 font-mono text-xs font-semibold text-[#F2EFE9]">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="shrink-0 rounded bg-[#252E29] px-2 py-0.5 font-mono text-[11px] text-[#F2EFE9]">
                        {c.count} obs
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px] text-[#B4BBB6]">
                      <div>Stability {(c.stability * 100).toFixed(0)}%</div>
                      <div>Novelty {c.meanNovelty}</div>
                      <div className="truncate">{c.nearestKnown}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Selected Cluster Members */}
      {activeCluster && (
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#252E29] pb-3">
            <h3 className="font-display text-lg font-semibold text-[#F2EFE9]">
              Cluster Evidence: {activeCluster.name}
            </h3>
            <span className="font-mono text-xs text-[#C89B3C]">
              Stability {(activeCluster.stability * 100).toFixed(0)}%
            </span>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeCluster.members.map((m) => {
              const aud = m.audioId ? audioItems.find((a) => a.id === m.audioId) : null;
              const img = m.imageId ? imageItems.find((i) => i.id === m.imageId) : null;
              return (
                <div key={m.id} className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-xs font-semibold text-[#F2EFE9]">
                      {m.label}
                    </span>
                    <span className="shrink-0 rounded bg-[#C84B31]/20 px-2 py-0.5 font-mono text-[10px] text-[#C84B31]">
                      {m.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#8E9791]">{m.contextNote}</p>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div>
                      <span className="text-[#8E9791]">Nearest: </span>
                      <span className="text-[#F2EFE9]">{m.nearestKnown}</span>
                    </div>
                    <div>
                      <span className="text-[#8E9791]">Bio Conf: </span>
                      <span className="text-[#C89B3C]">{m.biologicalConfidence}</span>
                    </div>
                    <div>
                      <div className="text-[#4E8C6E]">Sim {m.similarityScore}</div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#131815]">
                        <div
                          className="h-full bg-[#4E8C6E]"
                          style={{ width: `${Math.min(100, m.similarityScore * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="text-[#C84B31]">Nov {m.noveltyScore}</div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#131815]">
                        <div
                          className="h-full bg-[#C84B31]"
                          style={{ width: `${Math.min(100, m.noveltyScore * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  {aud && <audio controls src={aud.url} className="mt-3 h-8 w-full" />}
                  {img && (
                    <img
                      src={img.previewUrl}
                      alt={img.filename}
                      className="mt-3 h-28 w-full rounded object-cover"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Multimodal Evidence Fusion Contribution + Card Grid */}
      {records.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
                  Audio, Image &amp; Ecological Compatibility Fusion
                </h3>
                <p className="mt-0.5 text-sm text-[#B4BBB6]">
                  {fusionCounts.agree} agree · {fusionCounts.disagree} conflicts ·{' '}
                  {fusionCounts.missing} missing-modality guards applied
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'AGREE', 'DISAGREE', 'MISSING_MODALITY'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFusionFilter(k)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-xs ${
                      fusionFilter === k
                        ? 'bg-[#4E8C6E] text-[#0B0E0C]'
                        : 'border border-[#252E29] bg-[#0B0E0C] text-[#B4BBB6]'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fusionChartData}>
                  <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                  <XAxis dataKey="label" stroke="#B4BBB6" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#B4BBB6" tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B0E0C',
                      borderColor: '#252E29',
                      borderRadius: 8,
                      color: '#F2EFE9',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="audio" name="Audio %" fill="#C89B3C" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="image" name="Image %" fill="#7AA692" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="ecology" name="Ecology %" fill="#5A7265" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="fusion" name="Fusion %" fill="#4E8C6E" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
              {visibleFusion.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#F2EFE9]">
                      {r.siteId} · {r.speciesId}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium ${
                        r.agreement === 'AGREE'
                          ? 'bg-[#4E8C6E]/20 text-[#4E8C6E]'
                          : r.agreement === 'DISAGREE'
                            ? 'bg-[#C84B31]/20 text-[#C84B31]'
                            : 'bg-[#C89B3C]/20 text-[#C89B3C]'
                      }`}
                    >
                      {r.agreement}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-1 font-mono text-[11px]">
                    <div>
                      <div className="text-[#8E9791]">Aud</div>
                      <div>
                        {r.audioConfidence !== null
                          ? `${(r.audioConfidence * 100).toFixed(0)}%`
                          : 'Miss'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#8E9791]">Img</div>
                      <div>
                        {r.imageConfidence !== null
                          ? `${(r.imageConfidence * 100).toFixed(0)}%`
                          : 'Miss'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#8E9791]">Eco</div>
                      <div className="text-[#4E8C6E]">{(r.ecologyScore * 100).toFixed(0)}%</div>
                    </div>
                    <div>
                      <div className="text-[#8E9791]">Fus</div>
                      <div className="font-semibold text-[#F2EFE9]">
                        {(r.fusionConfidence * 100).toFixed(0)}%
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[#8E9791]">{r.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
