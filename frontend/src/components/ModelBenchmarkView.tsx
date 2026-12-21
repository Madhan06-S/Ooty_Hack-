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
            <h1 className="font-display text-3xl font-semibold text-[#F3F5F7]">
              Model Benchmark &amp; Validation
            </h1>
            <p className="mt-2 text-[15px] text-[#B0BAC5]">
              5-fold site-grouped cross-validation (
              <span className="font-mono text-xs text-[#F3F5F7]">
                GroupKFold by site_id
              </span>
              ) with zero spatial leakage. Cleaning survey keys and adding
              wave-neighbor context improved AUROC from{' '}
              <strong className="text-[#F3F5F7]">0.9161</strong> to{' '}
              <strong className="text-[#2EA073]">{best?.auroc.toFixed(4)}</strong>{' '}
              and unseen-site accuracy to{' '}
              <strong className="text-[#2EA073]">
                {((best?.accuracy ?? 0) * 100).toFixed(2)}%
              </strong>
              .
            </p>
          </div>
          <div className="rounded-lg border border-[#222C36] bg-[#141B22] px-4 py-2 text-xs text-[#B0BAC5]">
            {trainingSource}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[#2EA073]/40 bg-[#141B22] p-6">
            <div className="flex items-center justify-between text-xs font-medium text-[#2EA073]">
              <span>Best Held-Out AUROC</span>
              <Award className="h-4 w-4" />
            </div>
            <div className="font-display mt-3 text-4xl font-semibold text-[#F3F5F7] tabular-nums">
              {best?.auroc.toFixed(4)}
            </div>
            <p className="mt-2 text-sm text-[#B0BAC5]">
              {best?.model} · {((best?.accuracy ?? 0) * 100).toFixed(2)}%
              accuracy · {best?.brier.toFixed(4)} Brier
            </p>
          </div>

          <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6">
            <div className="flex items-center justify-between text-xs font-medium text-[#D99B38]">
              <span>5-Model Ensemble (ENS5)</span>
              <Layers className="h-4 w-4" />
            </div>
            <div className="font-display mt-3 text-4xl font-semibold text-[#F3F5F7] tabular-nums">
              0.9624
            </div>
            <p className="mt-2 text-sm text-[#B0BAC5]">
              XGBoost + LightGBM + GradientBoosting + HistGradientBoosting +
              ExtraTrees (0.0750 Brier).
            </p>
          </div>

          <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6">
            <div className="flex items-center justify-between text-xs font-medium text-[#7D8996]">
              <span>LILA BC Camera-Trap Check</span>
              <Cpu className="h-4 w-4 text-[#2EA073]" />
            </div>
            <div className="font-display mt-3 text-4xl font-semibold text-[#F3F5F7] tabular-nums">
              {cameraTrapStats.silhouetteScore}
            </div>
            <p className="mt-2 text-sm text-[#B0BAC5]">
              {cameraTrapStats.imagesStreamed} real images ·{' '}
              {cameraTrapStats.clustersFound} clusters ·{' '}
              {cameraTrapStats.outliers} outliers ·{' '}
              {cameraTrapStats.lowQualityFlagged}/200 flagged.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#D99B38]/35 bg-[#D99B38]/10 px-5 py-4 text-sm text-[#F3F5F7]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D99B38]" />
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
          <div className="rounded-xl border border-[#222C36] bg-[#141B22] p-6 lg:col-span-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[#F3F5F7]">
                Model Comparison (%)
              </h2>
              <div className="flex gap-1 rounded-lg border border-[#222C36] bg-[#0D1117] p-1 text-xs font-medium">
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
                        ? 'bg-[#19222B] text-[#2EA073]'
                        : 'text-[#8B97A4] hover:text-[#F3F5F7]'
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
                    stroke="#222C36"
                    strokeDasharray="3 3"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    domain={[80, 100]}
                    stroke="#7D8996"
                    tick={{ fill: '#B0BAC5', fontSize: 11, fontFamily: 'Inter' }}
                    unit="%"
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={122}
                    stroke="#7D8996"
                    tick={{ fill: '#F3F5F7', fontSize: 11, fontFamily: 'Inter' }}
                  />
                  <Tooltip
                    cursor={{ fill: '#19222B' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as { name: string; value: number };
                      return (
                        <div className="rounded-lg border border-[#222C36] bg-[#0D1117] px-3 py-2 text-xs text-[#F3F5F7]">
                          <div className="font-medium">{d.name}</div>
                          <div className="font-mono text-[#2EA073]">{d.value}%</div>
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
                            ? '#2EA073'
                            : entry.name === 'Baseline LR'
                              ? '#D99B38'
                              : '#476A7C'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#222C36] bg-[#141B22] lg:col-span-7">
            <div className="border-b border-[#222C36] px-6 py-4">
              <h2 className="text-lg font-semibold text-[#F3F5F7]">
                5-Fold Site-Grouped Cross-Validation Leaderboard
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#222C36] bg-[#19222B] text-xs font-medium text-[#8B97A4]">
                    <th className="px-5 py-3">Model</th>
                    <th className="px-4 py-3 text-right">AUROC</th>
                    <th className="px-4 py-3 text-right">Accuracy</th>
                    <th className="px-4 py-3 text-right">Macro-F1</th>
                    <th className="px-4 py-3 text-right">Brier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222C36]/70 text-sm">
                  {leaderboard.map((row, idx) => (
                    <tr
                      key={row.model}
                      className={
                        idx === 0
                          ? 'bg-[#2EA073]/10'
                          : 'hover:bg-[#19222B]/70'
                      }
                    >
                      <td className="px-5 py-3">
                        <div className="font-medium text-[#F3F5F7]">
                          {row.model}
                        </div>
                        <div className="text-xs text-[#7D8996]">
                          {row.family}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#2EA073] tabular-nums">
                        {row.auroc.toFixed(4)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#F3F5F7] tabular-nums">
                        {(row.accuracy * 100).toFixed(2)}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#F3F5F7] tabular-nums">
                        {row.macro_f1.toFixed(4)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#B0BAC5] tabular-nums">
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
