import { EmptyState } from '../components/EmptyState';
import { useDataset } from '../context/DatasetContext';
import type { HumanReviewStatus } from '../types/platform';

const STATUS_OPTIONS: HumanReviewStatus[] = [
  'Needs review',
  'Under investigation',
  'Confirmed known species',
  'Unresolved',
  'Rejected as noise',
];

export function ResearchWorkspacePage() {
  const {
    status,
    dataset,
    audioItems,
    imageItems,
    expertReviews,
    setReviewStatus,
  } = useDataset();

  const items = [
    ...(dataset?.investigationItems ?? []),
    ...audioItems
      .filter((a) => a.status !== 'KNOWN_SPECIES')
      .map((a, idx) => ({
        id: a.id,
        siteId: 'Uploaded Audio',
        speciesId: a.predictedSpecies,
        evidenceSummary: `${a.filename} · ${a.durationSec}s · SNR ${a.snrDb} dB`,
        audioId: a.id,
        imageId: undefined,
        closestKnown: a.predictedSpecies,
        similarityScore: Number((1 - a.noveltyScore).toFixed(3)),
        ecologicalContext: `${a.peakFreqHz} Hz peak · ${a.events.length} events`,
        uncertainty: a.noveltyScore,
        clusterLabel: 'Audio QA Queue',
        priorityScore: Number((10 - idx * 0.2).toFixed(2)),
      })),
    ...imageItems
      .filter((im) => im.status !== 'KNOWN_SPECIES')
      .map((im, idx) => ({
        id: im.id,
        siteId: 'Uploaded Image',
        speciesId: im.predictedSpecies,
        evidenceSummary: `${im.filename} · ${im.width}×${im.height} · Blur ${im.blurScore}`,
        audioId: undefined,
        imageId: im.id,
        closestKnown: im.predictedSpecies,
        similarityScore: Number((1 - im.noveltyScore).toFixed(3)),
        ecologicalContext: `Brightness ${im.brightness}`,
        uncertainty: im.noveltyScore,
        clusterLabel: 'Image QA Queue',
        priorityScore: Number((10 - idx * 0.2).toFixed(2)),
      })),
  ];

  if (status === 'AWAITING_UPLOAD' || items.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Research Workspace (Scientific Investigation)
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Human-in-the-loop review queue for potentially unfamiliar or ambiguous observations.
          </p>
        </div>
        <EmptyState description="No investigation items active yet. Upload CSV datasets or audio/image observations to review uncertain detections and assign human-verified statuses." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#252E29] pb-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Research Workspace (Scientific Investigation)
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Inspect closest known species, similarity, ecological context, and epistemic uncertainty.
          </p>
        </div>
        <span className="rounded-md border border-[#C89B3C]/50 bg-[#C89B3C]/12 px-3 py-1 font-mono text-xs text-[#C89B3C]">
          Human-Reviewed Statuses · Not Automatic Scientific Conclusions
        </span>
      </div>

      <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-[#252E29] text-xs text-[#8E9791] uppercase">
                <th className="py-2.5 pr-3">Observation ID</th>
                <th className="px-3 py-2.5">Evidence</th>
                <th className="px-3 py-2.5">Closest Known Species</th>
                <th className="px-3 py-2.5">Similarity / Uncert.</th>
                <th className="px-3 py-2.5">Ecological Context</th>
                <th className="px-3 py-2.5">Cluster / Priority</th>
                <th className="py-2.5 pl-3">Human Review Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252E29]">
              {items.map((it) => {
                const current = expertReviews[it.id] ?? 'Needs review';
                return (
                  <tr key={it.id}>
                    <td className="py-3 pr-3 font-mono text-xs font-semibold text-[#F2EFE9]">
                      {it.id}
                    </td>
                    <td className="px-3 py-3 text-xs text-[#B4BBB6]">{it.evidenceSummary}</td>
                    <td className="px-3 py-3 text-xs text-[#F2EFE9]">{it.closestKnown}</td>
                    <td className="px-3 py-3 font-mono text-xs">
                      <span className="text-[#4E8C6E]">{it.similarityScore}</span> /{' '}
                      <span className="text-[#C84B31]">{it.uncertainty}</span>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#8E9791]">{it.ecologicalContext}</td>
                    <td className="px-3 py-3 font-mono text-xs text-[#C89B3C]">
                      {it.clusterLabel} · {it.priorityScore}
                    </td>
                    <td className="py-3 pl-3">
                      <select
                        aria-label={`Human review status for ${it.id}`}
                        value={current}
                        onChange={(e) =>
                          setReviewStatus(it.id, e.target.value as HumanReviewStatus)
                        }
                        className="rounded-md border border-[#252E29] bg-[#0B0E0C] px-2.5 py-1.5 text-xs font-medium text-[#F2EFE9]"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
