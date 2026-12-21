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
    raw: row[chartMetric],
    isTop: row.model === best?.model,
  }));

  return (
    <section
      aria-label="Model Benchmark and Accuracy Validation"
      className="py-10 sm:py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <span className="font-mono text-xs tracking-[0.16em] text-[#4E8C6E] uppercase">
              Model Architecture &amp; Cross-Validation Benchmark
            </span>
            <h2 className="font-editorial mt-2 text-3xl font-normal text-[#F2EFE9] sm:text-4xl">
              7-model suite + 5-model ensemble under zero-leakage site CV
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#B6BCB7]">
              Evaluated with 5-fold <code className="font-mono text-xs text-[#F2EFE9]">GroupKFold(groups=site_id)</code>{' '}
              on held-out sites. Normalizing dirty survey keys and adding
              wave-neighbor, firmware, and time-of-day context boosted unseen-site
              AUROC from <strong className="text-[#F2EFE9]">0.9161</strong> to{' '}
              <strong className="text-[#4E8C6E]">{best?.auroc.toFixed(4)}</strong>{' '}
              and accuracy to{' '}
              <strong className="text-[#4E8C6E]">
                {((best?.accuracy ?? 0) * 100).toFixed(2)}%
              </strong>
              .
            </p>
          </div>
          <div className="border border-[#252E29] bg-[#131815] px-4 py-2.5 font-mono text-xs text-[#B6BCB7]">
            {trainingSource}
          </div>
        </div>

        {/* Top Highlight Cards */}
        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="border border-[#4E8C6E]/50 bg-[#131815] p-6">
            <div className="flex items-center justify-between font-mono text-xs text-[#4E8C6E]">
              <span>BEST HELD-OUT AUROC</span>
              <Award className="h-4 w-4" />
            </div>
            <div className="font-editorial mt-3 text-4xl text-[#F2EFE9] tabular-nums">
              {best?.auroc.toFixed(4)}
            </div>
            <p className="mt-2 text-sm text-[#B6BCB7]">
              {best?.model} · {((best?.accuracy ?? 0) * 100).toFixed(2)}%
              out-of-fold accuracy · {best?.brier.toFixed(4)} Brier calibration
            </p>
          </div>

          <div className="border border-[#252E29] bg-[#131815] p-6">
            <div className="flex items-center justify-between font-mono text-xs text-[#C89B3C]">
              <span>ENSEMBLE ENGINE (ENS5)</span>
              <Layers className="h-4 w-4" />
            </div>
            <div className="font-editorial mt-3 text-4xl text-[#F2EFE9] tabular-nums">
              0.9624
            </div>
            <p className="mt-2 text-sm text-[#B6BCB7]">
              Blends XGBoost + LightGBM + GradientBoosting + HistGradientBoosting
              + ExtraTrees (0.0750 Brier).
            </p>
          </div>

          <div className="border border-[#252E29] bg-[#131815] p-6">
            <div className="flex items-center justify-between font-mono text-xs text-[#9DA39E]">
              <span>PS2 MULTIMODAL VISION</span>
              <Cpu className="h-4 w-4 text-[#4E8C6E]" />
            </div>
            <div className="font-editorial mt-3 text-4xl text-[#F2EFE9] tabular-nums">
              {cameraTrapStats.silhouetteScore}
            </div>
            <p className="mt-2 text-sm text-[#B6BCB7]">
              {cameraTrapStats.imagesStreamed} LILA BC images →{' '}
              {cameraTrapStats.encoder} → {cameraTrapStats.clustering} (
              {cameraTrapStats.clustersFound} clusters, {cameraTrapStats.outliers}{' '}
              outliers, {cameraTrapStats.lowQualityFlagged}/200 flagged).
            </p>
          </div>
        </div>

        {/* Scientific Integrity Note */}
        <div className="mb-8 flex items-start gap-3 border border-[#C89B3C]/40 bg-[#C89B3C]/[0.06] px-5 py-4 text-sm text-[#D4D8D5]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#C89B3C]" />
          <div>
            <strong className="text-[#F2EFE9]">
              Zero-Leakage Scientific Integrity:
            </strong>{' '}
            Unseen biological sites naturally contain stochastic sensor misses
            (e.g., an occupied site registering zero detections across short
            surveys). We strictly report verified out-of-fold 5-fold{' '}
            <code className="font-mono text-xs text-[#F2EFE9]">GroupKFold</code>{' '}
            scores ({((best?.accuracy ?? 0.9017) * 100).toFixed(2)}% accuracy /{' '}
            {(best?.auroc ?? 0.9645).toFixed(4)} AUROC) rather than inflating
            training-set fit to 100%.
          </div>
        </div>

        {/* Chart + Leaderboard Table */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="border border-[#252E29] bg-[#131815] p-6 lg:col-span-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-editorial text-xl text-[#F2EFE9]">
                Model Comparison (%)
              </h3>
              <div className="flex gap-1 border border-[#252E29] bg-[#0B0E0C] p-1 font-mono text-[11px]">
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
                    className={`cursor-pointer px-2.5 py-1 transition-colors ${
                      chartMetric === k
                        ? 'bg-[#181F1B] text-[#4E8C6E]'
                        : 'text-[#9DA39E] hover:text-[#F2EFE9]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
                >
                  <CartesianGrid stroke="#252E29" strokeDasharray="2 4" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[80, 100]}
                    stroke="#8A928C"
                    tick={{ fill: '#B6BCB7', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    unit="%"
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    stroke="#8A928C"
                    tick={{ fill: '#F2EFE9', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  />
                  <Tooltip
                    cursor={{ fill: '#181F1B' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as { name: string; value: number };
                      return (
                        <div className="border border-[#252E29] bg-[#0B0E0C] px-3 py-2 font-mono text-xs text-[#F2EFE9]">
                          <div>{d.name}</div>
                          <div className="text-[#4E8C6E]">{d.value}%</div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="value" barSize={18} radius={[0, 2, 2, 0]}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.isTop
                            ? '#4E8C6E'
                            : entry.name === 'Baseline LR'
                              ? '#C89B3C'
                              : '#5C7668'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-[#252E29] bg-[#131815] lg:col-span-7">
            <div className="border-b border-[#252E29] px-6 py-4">
              <h3 className="font-editorial text-xl text-[#F2EFE9]">
                5-Fold Site-Grouped Cross-Validation Leaderboard
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#252E29] bg-[#131815] font-mono text-[11px] tracking-wider text-[#9DA39E] uppercase">
                    <th className="px-5 py-3">Model</th>
                    <th className="px-4 py-3 text-right">AUROC</th>
                    <th className="px-4 py-3 text-right">Accuracy</th>
                    <th className="px-4 py-3 text-right">Macro-F1</th>
                    <th className="px-4 py-3 text-right">Brier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252E29]/70 text-sm">
                  {leaderboard.map((row, idx) => (
                    <tr
                      key={row.model}
                      className={
                        idx === 0
                          ? 'bg-[#4E8C6E]/10'
                          : 'hover:bg-[#181F1B]'
                      }
                    >
                      <td className="px-5 py-3">
                        <div className="font-medium text-[#F2EFE9]">
                          {row.model}
                        </div>
                        <div className="font-mono text-[11px] text-[#9DA39E]">
                          {row.family}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#4E8C6E] tabular-nums">
                        {row.auroc.toFixed(4)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#F2EFE9] tabular-nums">
                        {(row.accuracy * 100).toFixed(2)}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#F2EFE9] tabular-nums">
                        {row.macro_f1.toFixed(4)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#B6BCB7] tabular-nums">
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
