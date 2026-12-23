import {
  Bar,
  BarChart,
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

export function ModelsAndMetricsSection() {
  const { dataset } = useDataset();
  const eb = dataset?.evaluationBundle ?? null;
  const leaderboard = dataset?.leaderboard ?? [];

  if (!eb && leaderboard.length === 0) return null;

  const modelCompareData = leaderboard.map((row) => ({
    model: row.model.split('(')[0].trim().slice(0, 18),
    aurocPct: row.auroc !== null ? Number((row.auroc * 100).toFixed(2)) : 0,
    macroF1Pct: row.macro_f1 !== null ? Number((row.macro_f1 * 100).toFixed(2)) : 0,
    accuracyPct: row.accuracy !== null ? Number((row.accuracy * 100).toFixed(2)) : 0,
  }));

  return (
    <section
      id="sec-models"
      aria-label="Model Comparison and Validation Metrics"
      className="scroll-mt-20 space-y-6 border-t border-[#252E29] pt-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-xs tracking-widest text-[#8E9791] uppercase">
            02 / Models &amp; Scientific Validation
          </div>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#F2EFE9] sm:text-3xl">
            Model Performance, Calibration &amp; Modality Comparison
          </h2>
          {eb && (
            <p className="mt-1 text-sm text-[#B4BBB6]">
              Active model: <span className="font-mono text-[#4E8C6E]">{eb.modelVersion}</span> ·{' '}
              Evaluated {new Date(eb.lastEvaluatedAt).toLocaleString()}
            </p>
          )}
        </div>
        {eb && (
          <span className="rounded-md border border-[#4E8C6E]/40 bg-[#4E8C6E]/10 px-3 py-1 font-mono text-xs text-[#4E8C6E]">
            Site-Grouped 5-Fold OOF Verified
          </span>
        )}
      </div>

      {/* Scorecard Grid */}
      {eb && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {[
            ['Macro F1', eb.macro_f1.toFixed(4), '#4E8C6E'],
            ['Precision', eb.precision.toFixed(4), '#F2EFE9'],
            ['Recall', eb.recall.toFixed(4), '#F2EFE9'],
            ['Open-Set AUROC', eb.auroc.toFixed(4), '#4E8C6E'],
            ['ECE / Brier', `${eb.ece.toFixed(3)} / ${eb.brier.toFixed(3)}`, '#C89B3C'],
            ['Latency', `${eb.inferenceLatencyMs} ms`, '#B4BBB6'],
          ].map(([label, val, color]) => (
            <div key={label} className="rounded-xl border border-[#252E29] bg-[#131815] p-4">
              <div className="text-xs text-[#8E9791]">{label}</div>
              <div
                className="font-display mt-1.5 text-2xl font-semibold tabular-nums"
                style={{ color }}
              >
                {val}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Visual Model Comparison Chart + Modality Comparison Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {modelCompareData.length > 0 && (
          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-7">
            <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
              Candidate Models Comparison (%)
            </h3>
            <p className="mt-1 text-sm text-[#B4BBB6]">
              All trained/evaluated models compared side-by-side by AUROC, Macro-F1, and Accuracy.
            </p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={modelCompareData}>
                  <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                  <XAxis dataKey="model" stroke="#B4BBB6" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} stroke="#B4BBB6" unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B0E0C',
                      borderColor: '#252E29',
                      borderRadius: 8,
                      color: '#F2EFE9',
                    }}
                  />
                  <Legend />
                  <Bar
                    dataKey="aurocPct"
                    name="AUROC %"
                    fill="#4E8C6E"
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="macroF1Pct"
                    name="Macro-F1 %"
                    fill="#C89B3C"
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="accuracyPct"
                    name="Accuracy %"
                    fill="#7AA692"
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {eb && (
          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-5">
            <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
              Audio vs. Image vs. Fusion Ablation
            </h3>
            <p className="mt-1 text-sm text-[#B4BBB6]">
              Multimodal fusion reliability compared against single-sensor baselines.
            </p>
            <div className="mt-4 space-y-3">
              {eb.modalityComparison.map((m) => (
                <div
                  key={m.modality}
                  className="rounded-lg border border-[#252E29] bg-[#0B0E0C] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#F2EFE9]">{m.modality}</span>
                    <span className="font-mono text-xs text-[#8E9791]">
                      n = {m.samples}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-xs">
                    <div>
                      <span className="text-[#8E9791]">AUROC </span>
                      <span className="text-[#4E8C6E]">
                        {m.auroc !== null ? m.auroc.toFixed(4) : 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#8E9791]">F1 </span>
                      <span className="text-[#F2EFE9]">
                        {m.macroF1 !== null ? m.macroF1.toFixed(4) : 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#8E9791]">Brier </span>
                      <span className="text-[#C89B3C]">
                        {m.brier !== null ? m.brier.toFixed(4) : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ROC + Calibration + Confusion Matrix */}
      {eb && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-4">
            <h3 className="font-display text-lg font-semibold text-[#F2EFE9]">
              ROC Curve (AUROC {eb.auroc.toFixed(4)})
            </h3>
            <div className="mt-3 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={eb.rocCurve}>
                  <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                  <XAxis dataKey="fpr" type="number" domain={[0, 1]} stroke="#B4BBB6" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="tpr" type="number" domain={[0, 1]} stroke="#B4BBB6" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B0E0C',
                      borderColor: '#252E29',
                      borderRadius: 8,
                      color: '#F2EFE9',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="tpr"
                    name="TPR"
                    stroke="#4E8C6E"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-4">
            <h3 className="font-display text-lg font-semibold text-[#F2EFE9]">
              Calibration Curve (ECE {eb.ece.toFixed(4)})
            </h3>
            <div className="mt-3 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={eb.calibrationCurve}>
                  <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                  <XAxis dataKey="bin" stroke="#B4BBB6" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 1]} stroke="#B4BBB6" tick={{ fontSize: 11 }} />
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
                    dataKey="predicted"
                    name="Expected"
                    stroke="#C89B3C"
                    strokeDasharray="4 4"
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="observed"
                    name="Observed"
                    stroke="#4E8C6E"
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-4">
            <h3 className="font-display text-lg font-semibold text-[#F2EFE9]">
              Confusion Matrix
            </h3>
            {eb.confusionMatrix.length === 0 ? (
              <p className="mt-3 text-sm text-[#8E9791]">No matrix rows available.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-center font-mono text-xs">
                  <thead>
                    <tr>
                      <th className="p-1.5 text-left text-[#8E9791]">Act \ Pred</th>
                      {eb.confusionLabels.map((lbl) => (
                        <th key={lbl} className="p-1.5 text-[#B4BBB6]">
                          {lbl}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {eb.confusionMatrix.map((row, ri) => {
                      const maxCell = Math.max(1, ...eb.confusionMatrix.flat());
                      const rowSum = Math.max(1, row.reduce((a, b) => a + b, 0));
                      return (
                        <tr key={ri}>
                          <td className="p-1.5 text-left font-semibold text-[#F2EFE9]">
                            {eb.confusionLabels[ri] ?? `C${ri}`}
                          </td>
                          {row.map((val, ci) => {
                            const alpha = 0.14 + (val / maxCell) * 0.52;
                            return (
                              <td
                                key={ci}
                                className="border border-[#252E29] p-2.5 text-[#F2EFE9]"
                                style={{
                                  backgroundColor:
                                    ri === ci
                                      ? `rgba(78, 140, 110, ${alpha})`
                                      : `rgba(200, 75, 49, ${alpha * 0.85})`,
                                }}
                              >
                                <div className="font-semibold">{val}</div>
                                <div className="text-[10px] text-[#B4BBB6]">
                                  {((val / rowSum) * 100).toFixed(0)}%
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
