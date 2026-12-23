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
import { EmptyState } from '../components/EmptyState';
import { useDataset } from '../context/DatasetContext';

export function ModelEvaluationPage() {
  const { status, dataset } = useDataset();
  const eb = dataset?.evaluationBundle ?? null;

  if (status === 'AWAITING_UPLOAD' || !dataset || !eb) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Model Evaluation &amp; Validation
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Scientific classification, open-set AUROC, ECE calibration, confusion matrix, and modality ablation computed strictly from uploaded validation data.
          </p>
        </div>
        <EmptyState
          highlights={[
            'Macro-F1, Precision, Recall',
            'Open-Set ROC Curve (AUROC)',
            'ECE Reliability & Brier Calibration',
            'Confusion Matrix & Modality Ablation',
          ]}
          title={
            dataset && !eb
              ? 'No ground-truth validation labels in uploaded dataset'
              : 'No dataset uploaded yet'
          }
          description={
            dataset && !eb
              ? `Dataset "${dataset.datasetName}" was uploaded without ground-truth labels (reference_occupancy.csv or evaluation JSON). Include validation labels to compute Macro-F1, Precision, Recall, ROC curve, and ECE calibration.`
              : 'Upload a labelled CSV bundle (including reference_occupancy.csv) or an evaluation JSON report in Dataset Management to inspect model metrics.'
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#252E29] pb-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Model Evaluation &amp; Calibration
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Dataset: <span className="font-mono text-[#F2EFE9]">{eb.datasetName}</span> · Model:{' '}
            <span className="font-mono text-[#4E8C6E]">{eb.modelVersion}</span> · Evaluated{' '}
            <span className="font-mono text-xs">{new Date(eb.lastEvaluatedAt).toLocaleString()}</span>
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-md border border-[#4E8C6E]/40 bg-[#4E8C6E]/10 px-3 py-1 font-mono text-xs text-[#4E8C6E]">
          5-Fold GroupKFold OOF Verified
        </span>
      </div>

      {/* 6 Score Cards in clean 2x3 Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ['Macro F1', eb.macro_f1.toFixed(4), '#4E8C6E', 'Balanced harmonic class score'],
          ['Precision', eb.precision.toFixed(4), '#F2EFE9', 'Positive prediction exactness'],
          ['Recall', eb.recall.toFixed(4), '#F2EFE9', 'True presence sensitivity'],
          ['Open-Set AUROC', eb.auroc.toFixed(4), '#4E8C6E', 'Area under ROC discrimination'],
          [
            'Unknown Recall / FPR',
            eb.unknownRecall !== null ? `${eb.unknownRecall} / ${eb.unknownFpr ?? 'N/A'}` : 'Binary Task',
            '#C89B3C',
            'Out-of-distribution rejection rate',
          ],
          ['Inference Latency', `${eb.inferenceLatencyMs} ms`, '#B4BBB6', 'End-to-end validation runtime'],
        ].map(([label, val, color, note]) => (
          <div key={label} className="rounded-xl border border-[#252E29] bg-[#131815] p-5">
            <div className="text-xs text-[#8E9791]">{label}</div>
            <div
              className="font-display mt-1.5 text-3xl font-semibold tabular-nums"
              style={{ color }}
            >
              {val}
            </div>
            <div className="mt-1 text-xs text-[#B4BBB6]">{note}</div>
          </div>
        ))}
      </div>

      {/* ROC Curve + ECE Calibration Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
            ROC Curve (AUROC {eb.auroc.toFixed(4)})
          </h2>
          <p className="mt-1 text-xs text-[#8E9791]">
            Out-of-fold false positive rate vs. true positive rate across probability thresholds.
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={eb.rocCurve}>
                <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                <XAxis dataKey="fpr" type="number" domain={[0, 1]} stroke="#B4BBB6" name="FPR" />
                <YAxis dataKey="tpr" type="number" domain={[0, 1]} stroke="#B4BBB6" name="TPR" />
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
                  name="True Positive Rate"
                  stroke="#4E8C6E"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
            Calibration Curve (ECE {eb.ece.toFixed(4)} · Brier {eb.brier.toFixed(4)})
          </h2>
          <p className="mt-1 text-xs text-[#8E9791]">
            Predicted confidence bins vs. empirical frequency from out-of-fold validation predictions.
          </p>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={eb.calibrationCurve}>
                <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                <XAxis dataKey="bin" stroke="#B4BBB6" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 1]} stroke="#B4BBB6" />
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
                  name="Predicted Prob"
                  stroke="#C89B3C"
                  strokeDasharray="4 4"
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="observed"
                  name="Observed Fraction"
                  stroke="#4E8C6E"
                  strokeWidth={2.5}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Confusion Matrix Heatmap + Modality Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-5">
          <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
            Confusion Matrix
          </h2>
          {eb.confusionMatrix.length === 0 ? (
            <p className="mt-3 text-sm text-[#8E9791]">No confusion matrix rows provided.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-center font-mono text-xs">
                <thead>
                  <tr>
                    <th className="p-2 text-left text-[#8E9791]">Actual \ Pred</th>
                    {eb.confusionLabels.map((lbl) => (
                      <th key={lbl} className="p-2 text-[#B4BBB6]">
                        {lbl}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {eb.confusionMatrix.map((row, ri) => {
                    const maxCell = Math.max(1, ...eb.confusionMatrix.flat());
                    const rowSum = Math.max(
                      1,
                      row.reduce((a, b) => a + b, 0)
                    );
                    return (
                      <tr key={ri}>
                        <td className="p-2 text-left font-semibold text-[#F2EFE9]">
                          {eb.confusionLabels[ri] ?? `C${ri}`}
                        </td>
                        {row.map((val, ci) => {
                          const alpha = 0.12 + (val / maxCell) * 0.55;
                          const pct = ((val / rowSum) * 100).toFixed(1);
                          return (
                            <td
                              key={ci}
                              className="border border-[#252E29] p-3 text-[#F2EFE9]"
                              style={{
                                backgroundColor:
                                  ri === ci
                                    ? `rgba(78, 140, 110, ${alpha})`
                                    : `rgba(200, 75, 49, ${alpha * 0.85})`,
                              }}
                            >
                              <div className="text-sm font-semibold">{val}</div>
                              <div className="mt-0.5 text-[10px] text-[#B4BBB6]">{pct}%</div>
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

        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-7">
          <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
            Audio-Only vs. Image-Only vs. Fusion Comparison
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-[#252E29] text-xs text-[#8E9791] uppercase">
                  <th className="py-2 pr-3">Modality / Configuration</th>
                  <th className="px-3 py-2">AUROC</th>
                  <th className="px-3 py-2">Macro-F1</th>
                  <th className="px-3 py-2">Brier</th>
                  <th className="py-2 pl-3">Samples</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252E29]">
                {eb.modalityComparison.map((m) => (
                  <tr key={m.modality} className="hover:bg-[#19201C]/60">
                    <td className="py-2.5 pr-3 font-medium text-[#F2EFE9]">{m.modality}</td>
                    <td className="px-3 py-2.5 font-mono text-[#4E8C6E]">
                      {m.auroc !== null ? m.auroc.toFixed(4) : 'N/A'}
                    </td>
                    <td className="px-3 py-2.5 font-mono">
                      {m.macroF1 !== null ? m.macroF1.toFixed(4) : 'N/A'}
                    </td>
                    <td className="px-3 py-2.5 font-mono">
                      {m.brier !== null ? m.brier.toFixed(4) : 'N/A'}
                    </td>
                    <td className="py-2.5 pl-3 font-mono text-xs text-[#8E9791]">{m.samples}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Training / Validation Loss & Cluster Stability */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {eb.lossCurve.length > 0 && (
          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
            <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
              Fold Training &amp; Validation Log-Loss
            </h2>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={eb.lossCurve}>
                  <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                  <XAxis dataKey="step" stroke="#B4BBB6" />
                  <YAxis stroke="#B4BBB6" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B0E0C',
                      borderColor: '#252E29',
                      borderRadius: 8,
                      color: '#F2EFE9',
                    }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="trainLoss" name="Train Loss" stroke="#4E8C6E" isAnimationActive={false} />
                  <Line type="monotone" dataKey="valLoss" name="Val Loss" stroke="#C89B3C" isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {eb.clusterStability.length > 0 && (
          <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
            <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
              Cluster Stability Scores
            </h2>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={eb.clusterStability}>
                  <CartesianGrid stroke="#252E29" strokeDasharray="3 3" />
                  <XAxis dataKey="cluster" stroke="#B4BBB6" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 1]} stroke="#B4BBB6" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B0E0C',
                      borderColor: '#252E29',
                      borderRadius: 8,
                      color: '#F2EFE9',
                    }}
                  />
                  <Bar
                    dataKey="stability"
                    name="Stability"
                    fill="#4E8C6E"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Multi-Model Leaderboard */}
      <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
        <h2 className="font-display text-xl font-semibold text-[#F2EFE9]">
          Model Comparison Leaderboard (5-Fold GroupKFold)
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-[#252E29] text-xs text-[#8E9791] uppercase">
                <th className="py-2 pr-3">Model</th>
                <th className="px-3 py-2">AUROC</th>
                <th className="px-3 py-2">Accuracy</th>
                <th className="px-3 py-2">Macro-F1</th>
                <th className="px-3 py-2">Brier</th>
                <th className="py-2 pl-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252E29]">
              {dataset.leaderboard.map((row, idx) => (
                <tr key={row.model} className={idx === 0 ? 'bg-[#19201C]' : 'hover:bg-[#19201C]/50'}>
                  <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-[#F2EFE9]">
                    {row.model}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[#4E8C6E]">
                    {row.auroc !== null ? row.auroc.toFixed(4) : 'N/A'}
                  </td>
                  <td className="px-3 py-2.5 font-mono">
                    {row.accuracy !== null ? `${(row.accuracy * 100).toFixed(2)}%` : 'N/A'}
                  </td>
                  <td className="px-3 py-2.5 font-mono">
                    {row.macro_f1 !== null ? row.macro_f1.toFixed(4) : 'N/A'}
                  </td>
                  <td className="px-3 py-2.5 font-mono">
                    {row.brier !== null ? row.brier.toFixed(4) : 'N/A'}
                  </td>
                  <td className="py-2.5 pl-3 text-xs text-[#8E9791]">{row.notes ?? 'Evaluated'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
