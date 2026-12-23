import { useMemo, useState } from 'react';
import { Camera, UploadCloud } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { useDataset } from '../context/DatasetContext';
import { cosineSimilarity } from '../lib/platformAnalyzer';

export function ImageIntelligencePage() {
  const { imageItems, uploadMixedFiles, busy } = useDataset();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const active = imageItems.find((im) => im.id === selectedId) ?? imageItems[0] ?? null;

  const similarImages = useMemo(() => {
    if (!active || imageItems.length <= 1) return [];
    return imageItems
      .filter((im) => im.id !== active.id)
      .map((im) => ({
        item: im,
        similarity: Number(cosineSimilarity(active.featureVec, im.featureVec).toFixed(3)),
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 4);
  }, [active, imageItems]);

  const onFilePick = (files: FileList | null) => {
    if (!files?.length) return;
    void uploadMixedFiles(Array.from(files));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Image Intelligence
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Upload JPG or PNG camera-trap frames for YOLO animal bounding boxes, blur/darkness QA, and similar frame retrieval.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#4E8C6E] px-4 py-2 text-[14px] font-medium text-[#0B0E0C] transition-colors hover:bg-[#5FA582]">
          <UploadCloud className="h-4 w-4" />
          <span>{busy ? 'Inspecting...' : 'Upload JPG / PNG'}</span>
          <input
            type="file"
            multiple
            accept="image/*,.jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => onFilePick(e.target.files)}
          />
        </label>
      </div>

      {!active ? (
        <EmptyState
          title="No camera-trap images uploaded yet"
          highlights={[
            'YOLO Animal Bounding Boxes',
            'Laplacian Blur Detection',
            'Low-Light & Occlusion QA',
            'Similar Frame Retrieval',
          ]}
          description="Upload JPG or PNG camera-trap photos above or via Dataset Management to inspect bounding boxes, quality challenges, and batch similarity retrieval."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2 rounded-xl border border-[#252E29] bg-[#131815] p-4 lg:col-span-4">
            <h2 className="font-display text-lg font-semibold text-[#F2EFE9]">
              Uploaded Frames ({imageItems.length})
            </h2>
            <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
              {imageItems.map((im) => (
                <button
                  key={im.id}
                  type="button"
                  onClick={() => setSelectedId(im.id)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-lg border p-2.5 text-left transition-colors ${
                    im.id === active.id
                      ? 'border-[#4E8C6E] bg-[#19201C]'
                      : 'border-[#252E29] bg-[#0B0E0C] hover:border-[#4E8C6E]/50'
                  }`}
                >
                  <img
                    src={im.previewUrl}
                    alt={im.filename}
                    className="h-12 w-16 shrink-0 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-mono text-xs font-semibold text-[#F2EFE9]">
                      {im.filename}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-[#8E9791]">
                      {im.predictedSpecies}
                    </div>
                  </div>
                  <Camera className="h-4 w-4 shrink-0 text-[#4E8C6E]" />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-6 lg:col-span-8">
            <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#252E29] pb-4">
                <div>
                  <div className="font-mono text-xs text-[#8E9791]">
                    {active.filename} · {active.width}×{active.height}
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-semibold text-[#F2EFE9]">
                    {active.predictedSpecies}
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span
                      className={`rounded px-2.5 py-0.5 font-mono text-xs font-medium ${
                        active.status === 'KNOWN_SPECIES'
                          ? 'bg-[#4E8C6E]/20 text-[#4E8C6E]'
                          : active.status === 'UNKNOWN_CANDIDATE'
                            ? 'bg-[#C84B31]/20 text-[#C84B31]'
                            : 'bg-[#C89B3C]/20 text-[#C89B3C]'
                      }`}
                    >
                      {active.status} · {(active.confidence * 100).toFixed(1)}%
                    </span>
                    {active.challenges.map((c) => (
                      <span
                        key={c}
                        className="rounded border border-[#C89B3C]/40 bg-[#C89B3C]/10 px-2.5 py-0.5 text-xs text-[#C89B3C]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-right font-mono text-xs">
                  <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] px-3 py-2">
                    <div className="text-[#8E9791]">Blur Var</div>
                    <div className="mt-0.5 text-sm font-semibold text-[#F2EFE9]">{active.blurScore}</div>
                  </div>
                  <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] px-3 py-2">
                    <div className="text-[#8E9791]">Brightness</div>
                    <div className="mt-0.5 text-sm font-semibold text-[#F2EFE9]">{active.brightness}</div>
                  </div>
                  <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] px-3 py-2">
                    <div className="text-[#8E9791]">Quality</div>
                    <div className="mt-0.5 text-sm font-semibold text-[#4E8C6E]">
                      {(active.qualityScore * 100).toFixed(0)}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Centered Image Viewer with 1:1 Bounding Box Registration */}
              <div className="mt-4 flex justify-center overflow-hidden rounded-lg border border-[#252E29] bg-[#0B0E0C] p-2">
                <div className="relative inline-block">
                  <img
                    src={active.previewUrl}
                    alt={active.filename}
                    className="block max-h-[420px] w-auto max-w-full rounded object-contain"
                  />
                  {active.bboxes.length > 0 && (
                    <svg
                      viewBox="0 0 1 1"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      {active.bboxes.map((box, idx) => {
                        const labelText = `${box.label} ${(box.conf * 100).toFixed(0)}%`;
                        const tagW = Math.min(0.65, labelText.length * 0.019 + 0.02);
                        const tagY = box.y1 > 0.07 ? box.y1 - 0.055 : box.y1 + 0.01;
                        return (
                          <g key={idx}>
                            <rect
                              x={box.x1}
                              y={box.y1}
                              width={Math.max(0.01, box.x2 - box.x1)}
                              height={Math.max(0.01, box.y2 - box.y1)}
                              fill="none"
                              stroke="#4E8C6E"
                              strokeWidth={0.008}
                            />
                            <rect
                              x={box.x1}
                              y={tagY}
                              width={tagW}
                              height={0.05}
                              rx={0.008}
                              fill="#0B0E0C"
                              fillOpacity={0.85}
                            />
                            <text
                              x={box.x1 + 0.01}
                              y={tagY + 0.035}
                              fill="#4E8C6E"
                              fontSize={0.028}
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {labelText}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  )}
                </div>
              </div>
            </div>

            {/* Similar Image Retrieval Panel */}
            <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
              <h3 className="font-display text-lg font-semibold text-[#F2EFE9]">
                Similar Image Retrieval (Uploaded Batch Embeddings)
              </h3>
              {similarImages.length === 0 ? (
                <p className="mt-2 text-[14px] text-[#8E9791]">
                  Upload 2 or more images to compare visual embeddings within your uploaded batch.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {similarImages.map(({ item, similarity }) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className="cursor-pointer rounded-lg border border-[#252E29] bg-[#0B0E0C] p-2.5 text-left transition-colors hover:border-[#4E8C6E]"
                    >
                      <img
                        src={item.previewUrl}
                        alt={item.filename}
                        className="h-24 w-full rounded object-cover"
                      />
                      <div className="mt-2 truncate font-mono text-xs text-[#F2EFE9]">
                        {item.filename}
                      </div>
                      <div className="font-mono text-xs text-[#4E8C6E]">
                        Similarity {(similarity * 100).toFixed(1)}%
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
