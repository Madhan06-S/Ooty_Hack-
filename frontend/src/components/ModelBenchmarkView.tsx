import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Cpu, Layers, ShieldAlert } from 'lucide-react';
import type { ModelBenchmarkRow } from '../data/modelBenchmark';
import type { VerifiedSummary } from '../types/data';

interface ModelBenchmarkViewProps {
  leaderboard: ModelBenchmarkRow[];
  cameraTrapStats: VerifiedSummary['cameraTrapValidation'];
  trainingSource: string;
}

type MetricKey = 'auroc' | 'accuracy' | 'macro_f1';

export function ModelBenchmarkView({
  leaderboard,
  cameraTrapStats,
  trainingSource,
}: ModelBenchmarkViewProps) {
  const [chartMetric, setChartMetric] = useState<MetricKey>('auroc');
  const best = leaderboard[0];

  const chartData = leaderboard.map((row) => ({
    name: row.model
      .replace(' (Normalized + Temporal)', ' (Opt)')
      .replace('Calibrated Ensemble (ENS5)', 'Ensemble (ENS5)')
      .replace('Mission 02 Official Baseline', 'Baseline LR'),
    value: Number((row[chartMetric] * 100).toFixed(2)),
    isTop: row.model === best?.model,
  }));

  return (
    <section
      aria-label="Model Benchmark and Accuracy Validation"
      className="py-10 sm:py-12"
    >
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl font-semibold text-[#12261D]">
              Model Benchmark &amp; Validation
            </h1>
            <p className="mt-2 text-[15px] text-[#3B5147]">
              5-fold site-grouped cross-validation (
              <span className="font-mono text-xs text-[#12261D]">
                GroupKFold by site_id
              </span>
              ) with zero spatial leakage. Cleaning survey keys and adding
              wave-neighbor context improved AUROC from{' '}
              <strong className="text-[#12261D]">0.9161</strong> to{' '}
              <strong className="text-[#16795A]">{best?.auroc.toFixed(4)}</strong>{' '}
              and unseen-site accuracy to{' '}
              <strong className="text-[#16795A]">
                {((best?.accuracy ?? 0) * 100).toFixed(2)}%
              </strong>
              .
            </p>
          </div>
          <div className="rounded-lg border border-[#DCE5DD] bg-[#FFFFFF] px-4 py-2 text-xs text-[#3B5147]">
            {trainingSource}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#16795A]/40 bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between text-xs font-medium text-[#16795A]">
              <span>Best Held-Out AUROC</span>
              <Award className="h-4 w-4" />
            </div>
            <div className="font-display mt-3 text-4xl font-semibold text-[#12261D] tabular-nums">
              {best?.auroc.toFixed(4)}
            </div>
            <p className="mt-2 text-sm text-[#3B5147]">
              {best?.model} · {((best?.accuracy ?? 0) * 100).toFixed(2)}%
              accuracy · {best?.brier.toFixed(4)} Brier
            </p>
          </div>

          <div className="rounded-2xl border border-[#DCE5DD] bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between text-xs font-medium text-[#C77A12]">
              <span>5-Model Ensemble (ENS5)</span>
              <Layers className="h-4 w-4" />
            </div>
            <div className="font-display mt-3 text-4xl font-semibold text-[#12261D] tabular-nums">
              0.9624
            </div>
            <p className="mt-2 text-sm text-[#3B5147]">
              XGBoost + LightGBM + GradientBoosting + HistGradientBoosting +
              ExtraTrees (0.0750 Brier).
            </p>
          </div>

          <div className="rounded-2xl border border-[#DCE5DD] bg-[#FFFFFF] p-6">
            <div className="flex items-center justify-between text-xs font-medium text-[#5E7368]">
              <span>LILA BC Camera-Trap Check</span>
              <Cpu className="h-4 w-4 text-[#16795A]" />
            </div>
            <div className="font-display mt-3 text-4xl font-semibold text-[#12261D] tabular-nums">
              {cameraTrapStats.silhouetteScore}
            </div>
            <p className="mt-2 text-sm text-[#3B5147]">
              {cameraTrapStats.imagesStreamed} real images ·{' '}
              {cameraTrapStats.clustersFound} clusters ·{' '}
              {cameraTrapStats.outliers} outliers ·{' '}
              {cameraTrapStats.lowQualityFlagged}/200 flagged.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-[#C77A12]/35 bg-[#C77A12]/10 px-5 py-4 text-sm text-[#12261D]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#C77A12]" />
          <div>
            <strong>Zero-Leakage Validation:</strong> Biological field surveys
            include genuine missed detections on occupied sites, so we strictly
            report out-of-fold 5-fold cross-validation scores (
            {((best?.accuracy ?? 0.9017) * 100).toFixed(2)}% accuracy /{' '}
            {(best?.auroc ?? 0.9645).toFixed(4)} AUROC) rather than inflating
            training fit to 100%.
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#DCE5DD] bg-[#FFFFFF] p-6 lg:col-span-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[#12261D]">
                Model Comparison (%)
              </h2>
              <div className="flex gap-1 rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] p-1 text-xs font-medium">
                {(
                  [
                    ['auroc', 'AUROC'],
                    ['accuracy', 'Accuracy'],
                    ['macro_f1', 'Macro-F1'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setChartMetric(k)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
                      chartMetric === k
                        ? 'bg-[#F1F5F1] text-[#16795A]'
                        : 'text-[#556B60] hover:text-[#12261D]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
                >
                  <CartesianGrid
                    stroke="#DCE5DD"
                    strokeDasharray="3 3"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    domain={[80, 100]}
                    stroke="#5E7368"
                    tick={{ fill: '#3B5147', fontSize: 11, fontFamily: 'Inter' }}
                    unit="%"
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={122}
                    stroke="#5E7368"
                    tick={{ fill: '#12261D', fontSize: 11, fontFamily: 'Inter' }}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F1' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as { name: string; value: number };
                      return (
                        <div className="rounded-lg border border-[#DCE5DD] bg-[#F4F7F4] px-3 py-2 text-xs text-[#12261D]">
                          <div className="font-medium">{d.name}</div>
                          <div className="font-mono text-[#16795A]">{d.value}%</div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="value" barSize={18} radius={[0, 4, 4, 0]}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.isTop
                            ? '#16795A'
                            : entry.name === 'Baseline LR'
                              ? '#C77A12'
                              : '#476A7C'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#DCE5DD] bg-[#FFFFFF] lg:col-span-7">
            <div className="border-b border-[#DCE5DD] px-6 py-4">
              <h2 className="text-lg font-semibold text-[#12261D]">
                5-Fold Site-Grouped Cross-Validation Leaderboard
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#DCE5DD] bg-[#F1F5F1] text-xs font-medium text-[#556B60]">
                    <th className="px-5 py-3">Model</th>
                    <th className="px-4 py-3 text-right">AUROC</th>
                    <th className="px-4 py-3 text-right">Accuracy</th>
                    <th className="px-4 py-3 text-right">Macro-F1</th>
                    <th className="px-4 py-3 text-right">Brier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5DD]/70 text-sm">
                  {leaderboard.map((row, idx) => (
                    <tr
                      key={row.model}
                      className={
                        idx === 0
                          ? 'bg-[#16795A]/10'
                          : 'hover:bg-[#F1F5F1]/70'
                      }
                    >
                      <td className="px-5 py-3">
                        <div className="font-medium text-[#12261D]">
                          {row.model}
                        </div>
                        <div className="text-xs text-[#5E7368]">
                          {row.family}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#16795A] tabular-nums">
                        {row.auroc.toFixed(4)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#12261D] tabular-nums">
                        {(row.accuracy * 100).toFixed(2)}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#12261D] tabular-nums">
                        {row.macro_f1.toFixed(4)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#3B5147] tabular-nums">
                        {row.brier.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
