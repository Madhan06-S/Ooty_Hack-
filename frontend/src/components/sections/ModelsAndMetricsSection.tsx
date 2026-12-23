import {
  CartesianGrid,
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
  const species = dataset?.speciesBreakdown ?? [];
  const eb = dataset?.evaluationBundle ?? null;

  if (!dataset || (species.length === 0 && !eb)) return null;

  return (
    <section
      id="sec-species-models"
      aria-label="Species and Model Performance"
      className="scroll-mt-24 space-y-8 border-t border-[#E5E7EB] pt-12"
    >
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#111827] sm:text-3xl">
          Species &amp; Model Performance
        </h2>
        <p className="mt-1 text-[15px] text-[#4B5563]">
          Detected species occupancy breakdown alongside out-of-fold validation metrics, confusion matrix, and ROC curve.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Clean Species / Guild Summary Table */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm lg:col-span-6">
          <h3 className="font-display text-xl font-semibold text-[#111827]">
            Detected Species &amp; Guild Summary
          </h3>
          <p className="mt-1 text-sm text-[#4B5563]">
            Comparing raw detector counts against quality-adjusted occupancy across all {species.length} taxa.
          </p>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-xs font-semibold text-[#4B5563] uppercase">
                  <th className="py-3 pr-3">Species</th>
                  <th className="px-3 py-3">Type</th>
                  <th className="px-3 py-3">Raw Det %</th>
                  <th className="px-3 py-3">Corrected Occ %</th>
                  <th className="py-3 pl-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {species.map((sp) => {
                  const hasLoss = sp.genuineLosses > 0;
                  const hasGain = sp.genuineGains > 0;
                  return (
                    <tr key={sp.species_id} className="hover:bg-[#F8F9F7]">
                      <td className="py-3.5 pr-3 font-mono text-sm font-semibold text-[#111827]">
                        {sp.species_id}
                      </td>
                      <td className="px-3 py-3.5 text-[#111827]">
                        <div>{sp.guild}</div>
                        <div className="text-xs text-[#4B5563]">{sp.dominantModality}</div>
                      </td>
                      <td className="px-3 py-3.5 font-mono text-[#4B5563]">
                        {(sp.rawDetectionRate * 100).toFixed(1)}%
                      </td>
                      <td className="px-3 py-3.5 font-mono font-semibold text-[#15803D]">
                        {(sp.meanOccProb * 100).toFixed(1)}%
                      </td>
                      <td className="py-3.5 pl-3">
                        <div className="flex flex-wrap gap-1.5">
                          {hasLoss && (
                            <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-medium text-[#B91C1C]">
                              {sp.genuineLosses} loss
                            </span>
                          )}
                          {hasGain && (
                            <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-medium text-[#15803D]">
                              {sp.genuineGains} gain
                            </span>
                          )}
                          {!hasLoss && !hasGain && (
                            <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-medium text-[#B45309]">
                              {sp.ghostDrops > 0 ? `${sp.ghostDrops} uncertain` : 'Stable'}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Model Validation Metrics + Confusion Matrix Heatmap + ROC Curve */}
        <div className="space-y-6 rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm lg:col-span-6">
          <div>
            <h3 className="font-display text-xl font-semibold text-[#111827]">
              Model Validation &amp; Calibration
            </h3>
            {eb ? (
              <p className="mt-1 text-sm text-[#4B5563]">
                {eb.modelVersion} · Evaluated cleanly with zero site overlap between CV folds.
              </p>
            ) : (
              <p className="mt-1 text-sm text-[#4B5563]">
                Upload ground-truth reference labels (reference_occupancy.csv) to unlock ROC &amp; Confusion Matrix validation.
              </p>
            )}
          </div>

          {eb && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  ['Macro-F1', eb.macro_f1.toFixed(4), '#15803D'],
                  ['Precision', eb.precision.toFixed(4), '#111827'],
                  ['Recall', eb.recall.toFixed(4), '#111827'],
                  ['Open-Set AUROC', eb.auroc.toFixed(4), '#15803D'],
                  ['ECE / Brier', `${eb.ece.toFixed(3)} / ${eb.brier.toFixed(3)}`, '#B45309'],
                  ['Latency', `${eb.inferenceLatencyMs} ms`, '#4B5563'],
                ].map(([label, val, color]) => (
                  <div
                    key={label}
                    className="rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-3.5"
                  >
                    <div className="text-xs font-medium text-[#4B5563]">{label}</div>
                    <div
                      className="font-display mt-1 text-xl font-semibold tabular-nums"
                      style={{ color }}
                    >
                      {val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Confusion Matrix */}
                <div>
                  <div className="mb-2 text-sm font-medium text-[#111827]">
                    Confusion Matrix
                  </div>
                  <table className="w-full border-collapse text-center font-mono text-xs">
                    <thead>
                      <tr>
                        <th className="p-1.5 text-left text-[#4B5563]">Actual \ Pred</th>
                        {eb.confusionLabels.map((lbl) => (
                          <th key={lbl} className="p-1.5 text-[#4B5563]">
                            {lbl}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {eb.confusionMatrix.map((row, ri) => {
                        const rowSum = Math.max(1, row.reduce((a, b) => a + b, 0));
                        return (
                          <tr key={ri}>
                            <td className="p-1.5 text-left font-semibold text-[#111827]">
                              {eb.confusionLabels[ri] ?? `C${ri}`}
                            </td>
                            {row.map((val, ci) => (
                              <td
                                key={ci}
                                className={`border border-[#E5E7EB] p-2.5 font-semibold ${
                                  ri === ci
                                    ? 'bg-[#DCFCE7] text-[#15803D]'
                                    : 'bg-[#FEE2E2] text-[#B91C1C]'
                                }`}
                              >
                                <div>{val}</div>
                                <div className="text-[11px] font-normal">
                                  {((val / rowSum) * 100).toFixed(0)}%
                                </div>
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* ROC Curve */}
                <div>
                  <div className="mb-2 text-sm font-medium text-[#111827]">
                    ROC Curve (AUROC {eb.auroc.toFixed(4)})
                  </div>
                  <div className="h-44 w-full rounded-lg border border-[#E5E7EB] bg-white p-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={eb.rocCurve}>
                        <CartesianGrid stroke="#E5E7EB" strokeDasharray="3 3" />
                        <XAxis dataKey="fpr" type="number" domain={[0, 1]} stroke="#4B5563" tick={{ fontSize: 11 }} />
                        <YAxis dataKey="tpr" type="number" domain={[0, 1]} stroke="#4B5563" tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#FFFFFF',
                            borderColor: '#E5E7EB',
                            borderRadius: 8,
                            color: '#111827',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="tpr"
                          name="TPR"
                          stroke="#15803D"
                          strokeWidth={2.5}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
