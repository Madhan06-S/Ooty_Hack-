import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../components/EmptyState';
import { useDataset } from '../context/DatasetContext';

export function MultimodalFusionPage() {
  const { status, dataset } = useDataset();
  const [filterAgreement, setFilterAgreement] = useState<
    'ALL' | 'AGREE' | 'DISAGREE' | 'MISSING_MODALITY'
  >('ALL');

  const records = dataset?.fusionRecords ?? [];

  const counts = useMemo(
    () => ({
      total: records.length,
      agree: records.filter((r) => r.agreement === 'AGREE').length,
      disagree: records.filter((r) => r.agreement === 'DISAGREE').length,
      missing: records.filter((r) => r.agreement === 'MISSING_MODALITY').length,
    }),
    [records]
  );

  const visibleRecords = useMemo(
    () =>
      filterAgreement === 'ALL'
        ? records
        : records.filter((r) => r.agreement === filterAgreement),
    [records, filterAgreement]
  );

  if (status === 'AWAITING_UPLOAD' || records.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Multimodal Intelligence &amp; Fusion
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Combines Audio, Camera-Trap Image, and Habitat/Ecology priors while never mistaking missing modalities for wildlife absence.
          </p>
        </div>
        <EmptyState
          highlights={[
            'Audio vs. Image Evidence',
            'Ecological Habitat Compatibility',
            'Missing Modality Guard',
            'Agreement / Conflict Indicators',
          ]}
          description="No multimodal fusion records available yet. Upload a CSV dataset bundle or unified manifest in Dataset Management to inspect modality agreement and contribution weights."
        />
      </div>
    );
  }

  const chartData = records.slice(0, 10).map((r) => ({
    label: `${r.siteId.replace('SITE-', 'S')}·${r.speciesId}`,
    audio: r.audioConfidence !== null ? Number((r.audioConfidence * 100).toFixed(1)) : 0,
    image: r.imageConfidence !== null ? Number((r.imageConfidence * 100).toFixed(1)) : 0,
    ecology: Number((r.ecologyScore * 100).toFixed(1)),
    fusion: Number((r.fusionConfidence * 100).toFixed(1)),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
          Multimodal Intelligence &amp; Fusion
        </h1>
        <p className="mt-1 text-[15px] text-[#B4BBB6]">
          How acoustic evidence, visual detections, and ecological priors combine—with explicit flags for disagreement and missing sensors.
        </p>
      </div>

      {/* Fusion Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-4">
          <div className="text-xs text-[#8E9791]">Fusion Pairs Inspected</div>
          <div className="font-display mt-1.5 text-2xl font-semibold text-[#F2EFE9] tabular-nums">
            {counts.total}
          </div>
        </div>
        <div className="rounded-xl border border-[#4E8C6E]/40 bg-[#131815] p-4">
          <div className="text-xs text-[#8E9791]">Modalities Agree</div>
          <div className="font-display mt-1.5 text-2xl font-semibold text-[#4E8C6E] tabular-nums">
            {counts.agree}
          </div>
        </div>
        <div className="rounded-xl border border-[#C84B31]/40 bg-[#131815] p-4">
          <div className="text-xs text-[#8E9791]">Disagreement / Conflict</div>
          <div className="font-display mt-1.5 text-2xl font-semibold text-[#C84B31] tabular-nums">
            {counts.disagree}
          </div>
        </div>
        <div className="rounded-xl border border-[#C89B3C]/40 bg-[#131815] p-4">
          <div className="text-xs text-[#8E9791]">Missing Modality Handled</div>
          <div className="font-display mt-1.5 text-2xl font-semibold text-[#C89B3C] tabular-nums">
            {counts.missing}
          </div>
        </div>
      </div>

      {/* Modality Contribution Chart */}
      <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
        <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
          Modality Contribution Comparison (%)
        </h2>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#B4BBB6" tick={{ fontSize: 12 }} />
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
              <Bar dataKey="audio" name="Audio %" fill="#C89B3C" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="image" name="Image %" fill="#7AA692" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="ecology" name="Ecology Prior %" fill="#5A7265" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="fusion" name="Fusion Output %" fill="#4E8C6E" radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Evidence Comparison Table */}
      <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
            Evidence Fusion Matrix &amp; Explanations
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'AGREE', 'DISAGREE', 'MISSING_MODALITY'] as const).map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                onClick={() => setFilterAgreement(statusKey)}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-mono text-xs ${
                  filterAgreement === statusKey
                    ? 'bg-[#4E8C6E] text-[#0B0E0C]'
                    : 'border border-[#252E29] bg-[#0B0E0C] text-[#B4BBB6]'
                }`}
              >
                {statusKey}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 max-h-[460px] overflow-auto">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead className="sticky top-0 bg-[#131815]">
              <tr className="border-b border-[#252E29] text-xs text-[#8E9791] uppercase">
                <th className="py-2.5 pr-3">Target</th>
                <th className="px-3 py-2.5">Audio</th>
                <th className="px-3 py-2.5">Image</th>
                <th className="px-3 py-2.5">Ecology</th>
                <th className="px-3 py-2.5">Fusion</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="py-2.5 pl-3">Plain-English Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252E29]">
              {visibleRecords.map((r) => (
                <tr key={r.id} className="hover:bg-[#19201C]/60">
                  <td className="py-3 pr-3 font-mono text-xs font-semibold text-[#F2EFE9]">
                    {r.siteId} · {r.speciesId}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs">
                    {r.audioConfidence !== null
                      ? `${r.audioPrediction} (${(r.audioConfidence * 100).toFixed(0)}%)`
                      : <span className="text-[#C89B3C]">Missing Audio</span>}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs">
                    {r.imageConfidence !== null
                      ? `${r.imagePrediction} (${(r.imageConfidence * 100).toFixed(0)}%)`
                      : <span className="text-[#C89B3C]">Missing Image</span>}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-[#4E8C6E]">
                    {(r.ecologyScore * 100).toFixed(0)}%
                  </td>
                  <td className="px-3 py-3 font-mono text-xs font-semibold text-[#F2EFE9]">
                    {(r.fusionConfidence * 100).toFixed(1)}%
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[11px] font-medium ${
                        r.agreement === 'AGREE'
                          ? 'bg-[#4E8C6E]/20 text-[#4E8C6E]'
                          : r.agreement === 'DISAGREE'
                            ? 'bg-[#C84B31]/20 text-[#C84B31]'
                            : 'bg-[#C89B3C]/20 text-[#C89B3C]'
                      }`}
                    >
                      {r.agreement}
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-xs text-[#B4BBB6]">{r.explanation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
