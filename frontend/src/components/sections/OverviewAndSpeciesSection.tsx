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
  const { dataset, audioItems, imageItems } = useDataset();

  const totalObs =
    (dataset?.summary.totalObservations ?? 0) + audioItems.length + imageItems.length;

  const evalMetricValue = dataset?.evaluationBundle?.auroc
    ? `${dataset.evaluationBundle.auroc.toFixed(4)} AUROC`
    : dataset?.summary.overallModelConfidence !== null &&
        dataset?.summary.overallModelConfidence !== undefined
      ? `${(dataset.summary.overallModelConfidence * 100).toFixed(1)}% Conf`
      : 'Blind';

  const evalSubLabel = dataset?.evaluationBundle
    ? `Macro-F1 ${dataset.evaluationBundle.macro_f1.toFixed(4)} · 5-fold GroupKFold`
    : dataset?.validationReport.hasReferenceLabels
      ? 'Out-of-fold validation score'
      : 'No ground-truth labels attached';

  const losses = dataset?.summary.genuineLosses ?? 0;
  const gains = dataset?.summary.genuineGains ?? 0;

  const trendChartData = (dataset?.waveDiagnostics ?? []).map((w) => ({
    wave: w.wave,
    rawDetectionPct: Number((w.rawDetRate * 100).toFixed(1)),
    correctedOccPct: Number((w.meanOccProb * 100).toFixed(1)),
  }));

  return (
    <section
      id="sec-overview"
      aria-label="Overview"
      className="scroll-mt-24 space-y-8 py-4"
    >
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#111827] sm:text-3xl">
          Overview
        </h2>
        <p className="mt-1 text-[15px] text-[#4B5563]">
          High-level biodiversity metrics and wave-over-wave occupancy estimates corrected for survey noise and silent sensors.
        </p>
      </div>

      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <div className="text-sm font-medium text-[#4B5563]">Total Observations</div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#111827] tabular-nums">
            {totalObs.toLocaleString()}
          </div>
          <div className="mt-1.5 text-sm text-[#4B5563]">
            {dataset
              ? `${dataset.summary.sitesCount} sites · ${dataset.summary.wavesCount} survey waves`
              : `${audioItems.length} audio · ${imageItems.length} images`}
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <div className="text-sm font-medium text-[#4B5563]">Model Accuracy / AUROC</div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#15803D] tabular-nums">
            {evalMetricValue}
          </div>
          <div className="mt-1.5 text-sm text-[#4B5563]">{evalSubLabel}</div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <div className="text-sm font-medium text-[#4B5563]">
            Genuine Species Losses vs. Gains
          </div>
          <div className="font-display mt-2 flex items-baseline gap-2.5 text-3xl font-semibold tabular-nums">
            <span className="text-[#B91C1C]">{losses} losses</span>
            <span className="text-lg font-normal text-[#9CA3AF]">/</span>
            <span className="text-[#15803D]">{gains} gains</span>
          </div>
          <div className="mt-1.5 text-sm text-[#4B5563]">
            Filtered from rain, blur &amp; zero-minute drops
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <div className="text-sm font-medium text-[#4B5563]">Audit Budget Used</div>
          <div className="font-display mt-2 text-3xl font-semibold text-[#111827] tabular-nums">
            {dataset
              ? `${dataset.summary.budgetUsed} / ${dataset.summary.budgetLimit} units`
              : 'N/A'}
          </div>
          <div className="mt-1.5 text-sm text-[#4B5563]">
            {dataset
              ? `${dataset.summary.sitesSelected} priority sites recommended`
              : 'Upload CSV dataset for site plan'}
          </div>
        </div>
      </div>

      {/* ONE Wide Clean Recharts Line Chart */}
      {trendChartData.length > 0 && (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#111827]">
                Raw Detection % vs. Bias-Corrected Occupancy % (W0–W3)
              </h3>
              <p className="mt-1 text-sm text-[#4B5563]">
                Survey-quality weighting separates missing observations from true population changes across survey waves.
              </p>
            </div>
          </div>

          <div className="mt-5 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendChartData}>
                <CartesianGrid stroke="#E5E7EB" strokeDasharray="3 3" />
                <XAxis dataKey="wave" stroke="#4B5563" tick={{ fontSize: 13 }} />
                <YAxis stroke="#4B5563" tick={{ fontSize: 13 }} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: 10,
                    color: '#111827',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="rawDetectionPct"
                  name="Raw Detection %"
                  stroke="#B45309"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#B45309' }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="correctedOccPct"
                  name="Bias-Corrected Occupancy %"
                  stroke="#15803D"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#15803D' }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
}
