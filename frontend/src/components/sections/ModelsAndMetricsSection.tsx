import {
  Area,
  AreaChart,
  CartesianGrid,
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
      id="models"
      aria-label="Models and Species Breakdown"
      className="scroll-mt-20 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
    >
      {/* Left 7 Cols: Species Occupancy Breakdown Table */}
      <article className="flex flex-col gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)] lg:col-span-7">
        <header className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-semibold text-[#111827]">
              Species Occupancy Breakdown
            </h2>
            <p className="text-[13px] text-[#4B5563]">
              {species.length} monitored indicator species · Bias-adjusted occupancy vs. raw detections
            </p>
          </div>
          <span className="font-mono text-[12px] font-medium text-[#4B5563] tabular-nums">
            n = {dataset.summary.totalObservations.toLocaleString()}
          </span>
        </header>

        <div className="w-full overflow-x-auto rounded-lg border border-[#E5E7EB]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F8F9F7]">
                <th className="px-4 py-2.5 text-[12px] font-medium tracking-[0.2px] text-[#4B5563] uppercase">
                  Species
                </th>
                <th className="px-4 py-2.5 text-right text-[12px] font-medium tracking-[0.2px] text-[#4B5563] uppercase">
                  Raw Det.
                </th>
                <th className="px-4 py-2.5 text-right text-[12px] font-medium tracking-[0.2px] text-[#4B5563] uppercase">
                  Corrected Occ.
                </th>
                <th className="px-4 py-2.5 text-[12px] font-medium tracking-[0.2px] text-[#4B5563] uppercase">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {species.map((sp) => {
                const isLoss = sp.genuineLosses > 0;
                const isGain = sp.genuineGains > 0;
                return (
                  <tr key={sp.species_id} className="transition-colors duration-150 hover:bg-[#F8F9F7]">
                    <td className="px-4 py-3">
                      <div className="font-mono text-[13px] font-semibold text-[#111827]">
                        {sp.species_id}
                      </div>
                      <div className="text-[12px] text-[#4B5563]">
                        {sp.guild} · {sp.dominantModality}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-[14px] text-[#4B5563] tabular-nums">
                      {(sp.rawDetectionRate * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right text-[14px] font-semibold text-[#15803D] tabular-nums">
                      {(sp.meanOccProb * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {isLoss && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDEA] px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap text-[#690005]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#B91C1C]" aria-hidden />
                            Genuine Loss ({sp.genuineLosses})
                          </span>
                        )}
                        {isGain && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F4E5] px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap text-[#003916]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" aria-hidden />
                            Verified Gain ({sp.genuineGains})
                          </span>
                        )}
                        {!isLoss && !isGain && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDE5] px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap text-[#532200]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#B45309]" aria-hidden />
                            {sp.ghostDrops > 0 ? `Effort Bias (${sp.ghostDrops})` : 'Stable'}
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
      </article>

      {/* Right 5 Cols: Model Performance + Confusion Matrix + ROC Curve */}
      <article className="flex flex-col justify-between gap-6 rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(17,24,39,0.04)] lg:col-span-5">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-semibold text-[#111827]">Model Performance</h2>
            <p className="text-[13px] text-[#4B5563]">
              {eb
                ? `${eb.modelVersion} · Site-grouped OOF validation`
                : 'No ground-truth validation labels uploaded'}
            </p>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded-md bg-[#F3F4F6] px-2.5 py-0.5 font-mono text-[12px] font-medium text-[#111827]">
            {eb ? '5-Fold CV' : 'Blind'}
          </span>
        </header>

        {eb ? (
          <>
            {/* 4 Key Metrics Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-3">
                <div className="text-[12px] font-medium text-[#4B5563]">Macro-F1</div>
                <div className="mt-0.5 text-[18px] font-semibold text-[#111827] tabular-nums">
                  {eb.macro_f1.toFixed(2)}
                </div>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-3">
                <div className="text-[12px] font-medium text-[#4B5563]">Precision</div>
                <div className="mt-0.5 text-[18px] font-semibold text-[#111827] tabular-nums">
                  {eb.precision.toFixed(2)}
                </div>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-3">
                <div className="text-[12px] font-medium text-[#4B5563]">Recall</div>
                <div className="mt-0.5 text-[18px] font-semibold text-[#111827] tabular-nums">
                  {eb.recall.toFixed(2)}
                </div>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-3">
                <div className="text-[12px] font-medium text-[#15803D]">AUROC</div>
                <div className="mt-0.5 text-[18px] font-semibold text-[#15803D] tabular-nums">
                  {eb.auroc.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Confusion Matrix */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-medium text-[#111827]">Confusion Matrix</h3>
                <span className="text-[12px] text-[#4B5563]">Actual vs. Predicted</span>
              </div>
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-3">
                <table className="w-full border-separate border-spacing-1.5 text-center">
                  <thead>
                    <tr>
                      <th />
                      {eb.confusionLabels.map((lbl) => (
                        <th key={lbl} className="py-1 text-[12px] font-medium text-[#4B5563]">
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
                          <td className="pr-2 text-right text-[12px] font-medium text-[#4B5563]">
                            {eb.confusionLabels[ri] ?? `C${ri}`}
                          </td>
                          {row.map((val, ci) => {
                            const pct = ((val / rowSum) * 100).toFixed(0);
                            const isDiag = ri === ci;
                            return (
                              <td
                                key={ci}
                                className={`rounded-[6px] py-2.5 tabular-nums ${
                                  isDiag
                                    ? ri === 0
                                      ? 'bg-[#15803D] text-white'
                                      : 'bg-[#E8F4E5] text-[#003916]'
                                    : 'border border-[#E5E7EB] bg-[#FFEDEA] text-[#690005]'
                                }`}
                              >
                                <div className="text-[13px] font-semibold">{pct}%</div>
                                <div className="text-[11px] opacity-85">{val}</div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ROC Curve with Subtle Green Area */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-medium text-[#111827]">ROC Curve</h3>
                <span className="font-mono text-[12px] font-medium text-[#15803D]">
                  AUC = {eb.auroc.toFixed(4)}
                </span>
              </div>
              <div className="h-36 w-full rounded-lg border border-[#E5E7EB] bg-white p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={eb.rocCurve}>
                    <CartesianGrid stroke="#E5E7EB" strokeDasharray="3 3" />
                    <XAxis dataKey="fpr" type="number" domain={[0, 1]} stroke="#4B5563" tick={{ fontSize: 10 }} />
                    <YAxis dataKey="tpr" type="number" domain={[0, 1]} stroke="#4B5563" tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E5E7EB',
                        borderRadius: 8,
                        color: '#111827',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="tpr"
                      name="True Positive Rate"
                      stroke="#15803D"
                      strokeWidth={2.5}
                      fill="#15803D"
                      fillOpacity={0.08}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        ) : (
          <div className="rounded-lg border border-dashed border-[#D1D5DB] bg-[#F8F9F7] p-6 text-center text-[13px] text-[#4B5563]">
            Upload labelled calibration observations (`reference_occupancy.csv`) or an evaluation JSON report to view Macro-F1, Precision, Recall, Confusion Matrix, and ROC Curve.
          </div>
        )}
      </article>
    </section>
  );
}
