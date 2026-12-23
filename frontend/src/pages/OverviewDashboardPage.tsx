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
import { ArrowRight } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { useDataset } from '../context/DatasetContext';

export function OverviewDashboardPage() {
  const { status, dataset, audioItems, imageItems, combinedClusters, setRoute } =
    useDataset();

  if (status === 'AWAITING_UPLOAD') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Overview Dashboard
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Upload CSV/JSON survey records, WAV/MP3 audio, or JPG/PNG camera-trap frames to populate biodiversity telemetry.
          </p>
        </div>
        <EmptyState
          highlights={[
            '5-File Mission CSV Bundle',
            'unified_manifest.csv',
            'evaluation_report.json',
            'WAV / MP3 Bioacoustics',
            'JPG / PNG Camera-Traps',
          ]}
          description="No dataset uploaded yet. Upload your files in Dataset Management to compute real occupancy predictions, species types, challenge diagnostics, and open-set discoveries."
        />
      </div>
    );
  }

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
  const overallConfidence =
    dataset?.summary.overallModelConfidence ?? avgMediaConf;

  const trendChartData = (dataset?.waveDiagnostics ?? []).map((w) => ({
    wave: w.wave,
    rawDetectionPct: Number((w.rawDetRate * 100).toFixed(1)),
    correctedOccPct: Number((w.meanOccProb * 100).toFixed(1)),
    uncertaintyPct: Number((w.meanUncertainty * 100).toFixed(1)),
  }));

  const selectedAuditSites = (dataset?.auditSites ?? [])
    .filter((s) => s.selected_for_audit)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Overview Dashboard
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Live summary computed strictly from uploaded files ({dataset ? dataset.datasetName : 'Uploaded Media Batch'}).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoute('datasets')}
          className="cursor-pointer rounded-lg border border-[#252E29] bg-[#131815] px-4 py-2 text-[14px] font-medium text-[#F2EFE9] transition-colors hover:border-[#4E8C6E]"
        >
          Manage Uploaded Dataset
        </button>
      </div>

      {/* 6 Core KPI Cards in clean 2x3 Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-5">
          <div className="flex items-center justify-between text-[13px] text-[#8E9791]">
            <span>Total Observations Analysed</span>
            <span className="font-mono text-[11px] text-[#B4BBB6]">GRID</span>
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#F2EFE9] tabular-nums">
            {totalObs.toLocaleString()}
          </div>
          <div className="mt-1 text-[13px] text-[#B4BBB6]">
            {dataset
              ? `${dataset.summary.sitesCount} sites · ${dataset.summary.wavesCount} waves`
              : 'Uploaded media batch'}
          </div>
        </div>

        <div className="rounded-xl border border-[#4E8C6E]/45 bg-[#131815] p-5">
          <div className="flex items-center justify-between text-[13px] text-[#8E9791]">
            <span>Known Species Identified</span>
            <span className="font-mono text-[11px] text-[#4E8C6E]">VERIFIED</span>
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#4E8C6E] tabular-nums">
            {knownSpecies}
          </div>
          <div className="mt-1 text-[13px] text-[#B4BBB6]">
            {dataset ? `${dataset.speciesBreakdown.length} taxa / guilds classified` : 'Media predictions'}
          </div>
        </div>

        <div className="rounded-xl border border-[#C84B31]/45 bg-[#131815] p-5">
          <div className="flex items-center justify-between text-[13px] text-[#8E9791]">
            <span>Unfamiliar Biological Patterns</span>
            <span className="font-mono text-[11px] text-[#C84B31]">OPEN-SET</span>
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#C84B31] tabular-nums">
            {unknownPatterns}
          </div>
          <div className="mt-1 text-[13px] text-[#B4BBB6]">
            {combinedClusters.length} clusters · {dataset?.summary.genuineLosses ?? 0} genuine losses
          </div>
        </div>

        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-5">
          <div className="flex items-center justify-between text-[13px] text-[#8E9791]">
            <span>Audio Recordings Processed</span>
            <span className="font-mono text-[11px] text-[#B4BBB6]">AUDIO</span>
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#F2EFE9] tabular-nums">
            {audioProcessed.toLocaleString()}
          </div>
          <div className="mt-1 text-[13px] text-[#B4BBB6]">WAV / MP3 + acoustic survey logs</div>
        </div>

        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-5">
          <div className="flex items-center justify-between text-[13px] text-[#8E9791]">
            <span>Camera-Trap Images Analysed</span>
            <span className="font-mono text-[11px] text-[#B4BBB6]">VISION</span>
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#F2EFE9] tabular-nums">
            {imagesAnalyzed.toLocaleString()}
          </div>
          <div className="mt-1 text-[13px] text-[#B4BBB6]">JPG / PNG frame &amp; occlusion QA</div>
        </div>

        <div className="rounded-xl border border-[#C89B3C]/45 bg-[#131815] p-5">
          <div className="flex items-center justify-between text-[13px] text-[#8E9791]">
            <span>Model Confidence / Accuracy</span>
            <span className="font-mono text-[11px] text-[#C89B3C]">EVAL</span>
          </div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#C89B3C] tabular-nums">
            {overallConfidence !== null ? `${(overallConfidence * 100).toFixed(1)}%` : 'Blind'}
          </div>
          <div className="mt-1 text-[13px] text-[#B4BBB6]">
            {dataset?.validationReport.hasReferenceLabels
              ? '5-fold GroupKFold CV score'
              : overallConfidence !== null
                ? 'Mean inference confidence'
                : 'No reference labels attached'}
          </div>
        </div>
      </div>

      {/* Main Split: Observation Trends Over Time + Recent Discoveries */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-7">
          <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
            Observation Trends Over Time
          </h2>
          <p className="mt-1 text-[14px] text-[#B4BBB6]">
            Raw detection rate vs. bias-corrected occupancy probability and epistemic uncertainty across survey waves.
          </p>

          {trendChartData.length > 0 ? (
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
          ) : (
            <div className="mt-6 flex h-56 items-center justify-center rounded-lg border border-dashed border-[#252E29] bg-[#0B0E0C] px-4 text-center text-[14px] text-[#8E9791]">
              Multi-wave trend series appears here when a wave-indexed survey CSV bundle is uploaded.
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
                Recent Discoveries &amp; Flags
              </h2>
              <p className="mt-1 text-[14px] text-[#B4BBB6]">
                Notable species losses, challenge flags, and unfamiliar candidates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRoute('unknown')}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-mono text-xs text-[#4E8C6E] hover:underline"
            >
              <span>Inspect</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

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
                  <span className="font-mono text-[11px] text-[#8E9791]">{item.timestamp}</span>
                </div>
                <p className="mt-1 text-[14px] text-[#B4BBB6]">{item.detail}</p>
              </div>
            ))}
            {audioItems.slice(0, 2).map((a) => (
              <div key={a.id} className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
                <div className="font-mono text-xs font-semibold text-[#4E8C6E]">
                  Audio: {a.filename}
                </div>
                <p className="mt-1 text-[14px] text-[#B4BBB6]">
                  {a.predictedSpecies} · SNR {a.snrDb} dB · {a.events.length} events
                </p>
              </div>
            ))}
            {imageItems.slice(0, 2).map((im) => (
              <div key={im.id} className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5">
                <div className="font-mono text-xs font-semibold text-[#4E8C6E]">
                  Image: {im.filename}
                </div>
                <p className="mt-1 text-[14px] text-[#B4BBB6]">
                  {im.predictedSpecies} · Blur {im.blurScore} · Brightness {im.brightness}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Priority Snapshot (when field optimization sites exist) */}
      {dataset && selectedAuditSites.length > 0 && (
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#252E29] pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
                Field Audit Plan Snapshot
              </h2>
              <p className="mt-1 text-[14px] text-[#B4BBB6]">
                {dataset.summary.sitesSelected} priority sites selected within {dataset.summary.budgetUsed}/{dataset.summary.budgetLimit} resource units (SOUTH: {dataset.summary.regions.SOUTH}, NORTH: {dataset.summary.regions.NORTH}, CENTRAL: {dataset.summary.regions.CENTRAL}).
              </p>
            </div>
            <div className="w-full sm:w-56">
              <div className="flex justify-between font-mono text-xs text-[#B4BBB6]">
                <span>Audit Budget</span>
                <span className="text-[#4E8C6E]">
                  {dataset.summary.budgetUsed} / {dataset.summary.budgetLimit} units
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#0B0E0C]">
                <div
                  className="h-full rounded-full bg-[#4E8C6E]"
                  style={{
                    width: `${Math.min(100, (dataset.summary.budgetUsed / Math.max(dataset.summary.budgetLimit, 1)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {selectedAuditSites.map((s) => (
              <div
                key={s.site_id}
                className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-[#F2EFE9]">
                    #{s.rank} · {s.site_id}
                  </span>
                  <span className="rounded bg-[#252E29] px-2 py-0.5 font-mono text-[11px] text-[#B4BBB6]">
                    {s.region} · Cost {s.audit_cost}
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-xs text-[#C89B3C]">
                  Priority Score: {s.priority_score.toFixed(2)}
                </div>
                <p className="mt-1 text-xs text-[#8E9791]">{s.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clear Species Types & Guilds Summary */}
      {dataset && dataset.speciesBreakdown.length > 0 && (
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
              Species Types &amp; Guild Breakdown
            </h2>
            <p className="mt-1 text-[14px] text-[#B4BBB6]">
              Every species classified by ecological guild, dominant modality, and bias-corrected occupancy.
            </p>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead className="bg-[#131815]">
                <tr className="border-b border-[#252E29] text-xs text-[#8E9791] uppercase">
                  <th className="py-2.5 pr-3">Species</th>
                  <th className="px-3 py-2.5">Species Type (Guild)</th>
                  <th className="px-3 py-2.5">Modality</th>
                  <th className="px-3 py-2.5">Raw Det.</th>
                  <th className="px-3 py-2.5">Corrected Occ.</th>
                  <th className="py-2.5 pl-3">Trends</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252E29]">
                {dataset.speciesBreakdown.map((sp) => (
                  <tr key={sp.species_id} className="hover:bg-[#19201C]/60">
                    <td className="py-2.5 pr-3 font-mono font-semibold text-[#F2EFE9]">
                      {sp.species_id}
                    </td>
                    <td className="px-3 py-2.5 text-[#F2EFE9]">{sp.guild}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-[#B4BBB6]">
                      {sp.dominantModality}
                    </td>
                    <td className="px-3 py-2.5 font-mono">
                      {(sp.rawDetectionRate * 100).toFixed(1)}%
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[#4E8C6E]">
                      {(sp.meanOccProb * 100).toFixed(1)}%
                    </td>
                    <td className="py-2.5 pl-3 font-mono text-xs">
                      <span className={sp.genuineLosses > 0 ? 'text-[#C84B31]' : 'text-[#8E9791]'}>
                        {sp.genuineLosses} loss
                      </span>{' '}
                      · <span className="text-[#4E8C6E]">{sp.genuineGains} gain</span> ·{' '}
                      <span className="text-[#C89B3C]">{sp.ghostDrops} ghost</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
