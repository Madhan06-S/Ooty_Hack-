import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, AlertTriangle, BadgeCheck, ClipboardCheck } from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';

export function OverviewAndSpeciesSection() {
  const { dataset, audioItems, imageItems } = useDataset();

  const totalObs =
    (dataset?.summary.totalObservations ?? 0) + audioItems.length + imageItems.length;

  const evalMetricValue = dataset?.evaluationBundle?.auroc
    ? dataset.evaluationBundle.auroc.toFixed(4)
    : dataset?.summary.overallModelConfidence !== null &&
        dataset?.summary.overallModelConfidence !== undefined
      ? `${(dataset.summary.overallModelConfidence * 100).toFixed(1)}%`
      : 'Blind';

  const evalSubLabel = dataset?.evaluationBundle
    ? `Macro-F1 ${dataset.evaluationBundle.macro_f1.toFixed(4)} across ${dataset.speciesBreakdown.length} classes`
    : 'Out-of-fold validation AUROC';

  const losses = dataset?.summary.genuineLosses ?? 0;
  const gains = dataset?.summary.genuineGains ?? 0;

  const trendChartData = (dataset?.waveDiagnostics ?? []).map((w) => ({
    wave: w.wave,
    rawDetectionPct: Number((w.rawDetRate * 100).toFixed(1)),
    correctedOccPct: Number((w.meanOccProb * 100).toFixed(1)),
  }));

  return (
    <>
      {/* Section 1: 4 Spacious KPI Cards */}
      <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <article className="flex h-full flex-col justify-between gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)]">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-[#4B5563]">Total Observations</h2>
            <Activity className="h-[18px] w-[18px] text-[#15803D]" aria-hidden />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-[36px] leading-[44px] font-semibold tracking-[-0.75px] text-[#111827] tabular-nums">
              {totalObs.toLocaleString()}
            </p>
            <p className="text-[13px] text-[#15803D] tabular-nums">
              {dataset
                ? `${dataset.summary.sitesCount} sites · ${dataset.summary.wavesCount} survey waves`
                : `${audioItems.length} audio · ${imageItems.length} images`}
            </p>
          </div>
        </article>

        <article className="flex h-full flex-col justify-between gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)]">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-[#4B5563]">Model AUROC</h2>
            <BadgeCheck className="h-[18px] w-[18px] text-[#15803D]" aria-hidden />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-[36px] leading-[44px] font-semibold tracking-[-0.75px] text-[#111827] tabular-nums">
              {evalMetricValue}
            </p>
            <p className="text-[13px] text-[#4B5563] tabular-nums">{evalSubLabel}</p>
          </div>
        </article>

        <article className="flex h-full flex-col justify-between gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)]">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-[#4B5563]">Genuine Losses</h2>
            <AlertTriangle className="h-[18px] w-[18px] text-[#B91C1C]" aria-hidden />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-[36px] leading-[44px] font-semibold tracking-[-0.75px] text-[#B91C1C] tabular-nums">
              {losses} trends
            </p>
            <p className="text-[13px] text-[#4B5563] tabular-nums">
              {gains} verified gains · Effort-bias filtered
            </p>
          </div>
        </article>

        <article className="flex h-full flex-col justify-between gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)]">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-medium text-[#4B5563]">Field Budget</h2>
            <ClipboardCheck className="h-[18px] w-[18px] text-[#15803D]" aria-hidden />
          </header>
          <div className="flex flex-col gap-1">
            <p className="text-[36px] leading-[44px] font-semibold tracking-[-0.75px] text-[#111827] tabular-nums">
              {dataset
                ? `${dataset.summary.budgetUsed} / ${dataset.summary.budgetLimit}`
                : '—'}
            </p>
            <p className="text-[13px] text-[#15803D]">
              {dataset
                ? `Allocated across ${dataset.summary.sitesSelected} priority sites`
                : 'Upload CSV bundle for audit plan'}
            </p>
          </div>
        </article>
      </div>

      {/* Section 2: Main Occupancy Trend Chart (Smooth Area + Dashed Baseline) */}
      {trendChartData.length > 0 && (
        <section aria-labelledby="trend-chart-heading">
          <article className="flex flex-col gap-6 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)]">
            <header className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 id="trend-chart-heading" className="text-[18px] font-semibold text-[#111827]">
                  Occupancy Trend: Raw Detections vs. Bias-Corrected
                </h2>
                <p className="text-[13px] text-[#4B5563]">
                  Adjusting for acoustic sensor effort, rain, and canopy obstruction across survey waves.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-0.5 w-3.5 bg-[#15803D]" />
                  <span className="text-[12px] font-medium text-[#111827]">
                    Bias-Corrected Occupancy %
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-[#6E7887]" />
                  <span className="text-[12px] font-medium text-[#4B5563]">
                    Raw Detections %
                  </span>
                </div>
              </div>
            </header>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={trendChartData}>
                  <defs>
                    <linearGradient id="canopyArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#15803D" stopOpacity={0.14} />
                      <stop offset="100%" stopColor="#15803D" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="wave" stroke="#4B5563" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} stroke="#4B5563" tick={{ fontSize: 12 }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E7EB',
                      borderRadius: 8,
                      color: '#111827',
                      boxShadow: '0 4px 12px rgba(17,24,39,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="correctedOccPct"
                    name="Bias-Corrected Occupancy %"
                    stroke="#15803D"
                    strokeWidth={2.75}
                    fill="url(#canopyArea)"
                    dot={{ r: 4.5, fill: '#15803D', stroke: '#FFFFFF', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="rawDetectionPct"
                    name="Raw Detections %"
                    stroke="#6E7887"
                    strokeWidth={2.25}
                    strokeDasharray="6 5"
                    dot={{ r: 4, fill: '#FFFFFF', stroke: '#6E7887', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </article>
        </section>
      )}
    </>
  );
}
