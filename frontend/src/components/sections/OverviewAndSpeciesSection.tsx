import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useDataset } from '../../context/DatasetContext';

export function OverviewAndSpeciesSection() {
  const { dataset, audioItems, imageItems, combinedClusters } = useDataset();

  const totalObs =
    (dataset?.summary.totalObservations ?? 0) + audioItems.length + imageItems.length;
  const knownSpecies =
    (dataset?.summary.knownSpeciesIdentified ?? 0) +
    audioItems.filter((a) => a.status === 'KNOWN_SPECIES').length +
    imageItems.filter((im) => im.status === 'KNOWN_SPECIES').length;
  const unknownPatterns = combinedClusters.reduce((s, c) => s + c.count, 0);
  const audioProcessed =
    (dataset?.summary.audioRecordingsProcessed ?? 0) + audioItems.length;
  const imagesAnalyzed =
    (dataset?.summary.cameraTrapImagesAnalyzed ?? 0) + imageItems.length;

  const mediaConfs = [
    ...audioItems.map((a) => a.confidence),
    ...imageItems.map((im) => im.confidence),
  ];
  const avgMediaConf = mediaConfs.length
    ? mediaConfs.reduce((a, b) => a + b, 0) / mediaConfs.length
    : null;
  const overallConfidence = dataset?.summary.overallModelConfidence ?? avgMediaConf;

  const trendChartData = (dataset?.waveDiagnostics ?? []).map((w) => ({
    wave: w.wave,
    rawDetectionPct: Number((w.rawDetRate * 100).toFixed(1)),
    correctedOccPct: Number((w.meanOccProb * 100).toFixed(1)),
    uncertaintyPct: Number((w.meanUncertainty * 100).toFixed(1)),
  }));

  return (
    <section
      id="sec-overview"
      aria-label="Field Summary and Species Guilds"
      className="scroll-mt-20 space-y-6 border-t border-[#252E29] pt-10"
    >
      <div>
        <div className="font-mono text-xs tracking-widest text-[#8E9791] uppercase">
          01 / Field Summary &amp; Species Guilds
        </div>
        <h2 className="font-display mt-1 text-2xl font-semibold text-[#F2EFE9] sm:text-3xl">
          Population Trends &amp; Species Breakdown
        </h2>
      </div>

      {/* 6 Editorial KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-4">
          <div className="text-xs text-[#8E9791]">Total Observations</div>
          <div className="font-display mt-1.5 text-2xl font-semibold text-[#F2EFE9] tabular-nums">
            {totalObs.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-[#B4BBB6]">
            {dataset
              ? `${dataset.summary.sitesCount} sites · ${dataset.summary.wavesCount} waves`
              : 'Uploaded media'}
          </div>
        </div>

        <div className="rounded-xl border border-[#4E8C6E]/45 bg-[#131815] p-4">
          <div className="text-xs text-[#8E9791]">Known Species</div>
          <div className="font-display mt-1.5 text-2xl font-semibold text-[#4E8C6E] tabular-nums">
            {knownSpecies}
          </div>
          <div className="mt-1 text-xs text-[#B4BBB6]">
            {dataset ? `${dataset.speciesBreakdown.length} guilds tracked` : 'Verified IDs'}
          </div>
        </div>

        <div className="rounded-xl border border-[#C84B31]/45 bg-[#131815] p-4">
          <div className="text-xs text-[#8E9791]">Genuine Losses</div>
          <div className="font-display mt-1.5 text-2xl font-semibold text-[#C84B31] tabular-nums">
            {dataset?.summary.genuineLosses ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#B4BBB6]">
            {dataset?.summary.genuineGains ?? 0} genuine gains
          </div>
        </div>

        <div className="rounded-xl border border-[#C84B31]/35 bg-[#131815] p-4">
          <div className="text-xs text-[#8E9791]">Unfamiliar Patterns</div>
          <div className="font-display mt-1.5 text-2xl font-semibold text-[#C84B31] tabular-nums">
            {unknownPatterns}
          </div>
          <div className="mt-1 text-xs text-[#B4BBB6]">
            {combinedClusters.length} clusters isolated
          </div>
        </div>

        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-4">
          <div className="text-xs text-[#8E9791]">Audio / Photos</div>
          <div className="font-display mt-1.5 text-2xl font-semibold text-[#F2EFE9] tabular-nums">
            {audioProcessed} / {imagesAnalyzed}
          </div>
          <div className="mt-1 text-xs text-[#B4BBB6]">Surveys &amp; media frames</div>
        </div>

        <div className="rounded-xl border border-[#C89B3C]/45 bg-[#131815] p-4">
          <div className="text-xs text-[#8E9791]">Validated Score</div>
          <div className="font-display mt-1.5 text-2xl font-semibold text-[#C89B3C] tabular-nums">
            {overallConfidence !== null ? `${(overallConfidence * 100).toFixed(1)}%` : 'Blind'}
          </div>
          <div className="mt-1 text-xs text-[#B4BBB6]">
            {dataset?.validationReport.hasReferenceLabels ? '5-fold GroupKFold' : 'Mean confidence'}
          </div>
        </div>
      </div>

      {/* Wave Chart + Key Findings */}
      {(trendChartData.length > 0 || (dataset?.recentDiscoveries.length ?? 0) > 0) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {trendChartData.length > 0 && (
            <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-7">
              <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
                Raw Detections vs. Bias-Corrected Occupancy Across Waves
              </h3>
              <p className="mt-1 text-sm text-[#B4BBB6]">
                Separates silent sensors and rain/obstruction drops from actual occupancy shifts.
              </p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendChartData}>
                    <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                    <XAxis dataKey="wave" stroke="#B4BBB6" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#B4BBB6" tick={{ fontSize: 12 }} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0B0E0C',
                        borderColor: '#252E29',
                        borderRadius: 8,
                        color: '#F2EFE9',
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="rawDetectionPct"
                      name="Raw Detection %"
                      stroke="#C89B3C"
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="correctedOccPct"
                      name="Corrected Occupancy %"
                      stroke="#4E8C6E"
                      strokeWidth={2.5}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="uncertaintyPct"
                      name="Uncertainty %"
                      stroke="#C84B31"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div
            className={`rounded-xl border border-[#252E29] bg-[#131815] p-6 ${
              trendChartData.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'
            }`}
          >
            <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
              Key Ecological Findings
            </h3>
            <div className="mt-4 space-y-3">
              {(dataset?.recentDiscoveries ?? []).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-xs font-semibold uppercase ${
                        item.severity === 'terracotta'
                          ? 'text-[#C84B31]'
                          : item.severity === 'ochre'
                            ? 'text-[#C89B3C]'
                            : 'text-[#4E8C6E]'
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="font-mono text-[11px] text-[#8E9791]">
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#B4BBB6]">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Visual Species Cards Grid (instead of row-wise scrolling table) */}
      {dataset && dataset.speciesBreakdown.length > 0 && (
        <div className="space-y-3">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
              Detected Species Types &amp; Guild Overview ({dataset.speciesBreakdown.length})
            </h3>
            <p className="text-sm text-[#B4BBB6]">
              Each species card compares raw detection frequency against bias-corrected occupancy.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {dataset.speciesBreakdown.map((sp) => (
              <div
                key={sp.species_id}
                className="rounded-xl border border-[#252E29] bg-[#131815] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-[#F2EFE9]">
                    {sp.species_id}
                  </span>
                  <span className="rounded bg-[#0B0E0C] px-2 py-0.5 font-mono text-[11px] text-[#B4BBB6]">
                    {sp.dominantModality}
                  </span>
                </div>
                <div className="mt-1 text-sm font-medium text-[#4E8C6E]">{sp.guild}</div>

                <div className="mt-3 space-y-1.5 font-mono text-xs">
                  <div className="flex justify-between text-[#8E9791]">
                    <span>Raw Det.</span>
                    <span className="text-[#C89B3C]">
                      {(sp.rawDetectionRate * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#0B0E0C]">
                    <div
                      className="h-full bg-[#C89B3C]"
                      style={{ width: `${Math.min(100, sp.rawDetectionRate * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[#8E9791]">
                    <span>Corrected Occ.</span>
                    <span className="text-[#4E8C6E]">{(sp.meanOccProb * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#0B0E0C]">
                    <div
                      className="h-full bg-[#4E8C6E]"
                      style={{ width: `${Math.min(100, sp.meanOccProb * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#252E29] pt-2.5 font-mono text-[11px]">
                  {sp.genuineLosses > 0 && (
                    <span className="rounded bg-[#C84B31]/20 px-1.5 py-0.5 text-[#C84B31]">
                      {sp.genuineLosses} loss
                    </span>
                  )}
                  {sp.genuineGains > 0 && (
                    <span className="rounded bg-[#4E8C6E]/20 px-1.5 py-0.5 text-[#4E8C6E]">
                      {sp.genuineGains} gain
                    </span>
                  )}
                  {sp.ghostDrops > 0 && (
                    <span className="rounded bg-[#C89B3C]/15 px-1.5 py-0.5 text-[#C89B3C]">
                      {sp.ghostDrops} ghost
                    </span>
                  )}
                  {sp.genuineLosses === 0 && sp.genuineGains === 0 && sp.ghostDrops === 0 && (
                    <span className="text-[#8E9791]">Stable ({sp.stableCount})</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
