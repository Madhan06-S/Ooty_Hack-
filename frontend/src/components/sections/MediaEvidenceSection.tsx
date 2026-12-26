import { useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Camera, Pause, Play } from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';
import { cosineSimilarity } from '../../lib/platformAnalyzer';
import type { UploadedAudioItem } from '../../types/platform';

function drawLightAudio(
  waveEl: HTMLCanvasElement | null,
  specEl: HTMLCanvasElement | null,
  item: UploadedAudioItem,
  playProgress: number
) {
  if (waveEl) {
    const ctx = waveEl.getContext('2d');
    if (ctx) {
      const w = waveEl.width;
      const h = waveEl.height;
      ctx.fillStyle = '#F8F9F7';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#E5E7EB';
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const mid = h / 2;
      item.waveform.forEach((amp, i) => {
        const x = (i / Math.max(item.waveform.length - 1, 1)) * w;
        const barH = Math.max(2, amp * (h * 0.44));
        ctx.moveTo(x, mid - barH);
        ctx.lineTo(x, mid + barH);
      });
      ctx.stroke();

      ctx.fillStyle = '#B45309';
      item.events.forEach((ev) => {
        const x = (ev.timeSec / Math.max(item.durationSec, 0.01)) * w;
        ctx.fillRect(x - 1, 0, 2, h);
      });

      if (playProgress > 0) {
        const px = Math.min(1, Math.max(0, playProgress)) * w;
        ctx.fillStyle = '#111827';
        ctx.fillRect(px - 1, 0, 2, h);
      }
    }
  }

  if (specEl && item.spectrogram.length > 0) {
    const ctx = specEl.getContext('2d');
    if (ctx) {
      const w = specEl.width;
      const h = specEl.height;
      const cols = item.spectrogram.length;
      const bins = item.spectrogram[0].length;
      const cw = w / Math.max(cols, 1);
      const ch = h / Math.max(bins, 1);
      for (let c = 0; c < cols; c++) {
        for (let b = 0; b < bins; b++) {
          const val = item.spectrogram[c][b];
          const r = val > 0.65 ? Math.round(180 + val * 60) : Math.round(240 - val * 180);
          const g = Math.round(245 - val * 90);
          const bl = Math.round(240 - val * 165);
          ctx.fillStyle = `rgb(${Math.max(20, r)}, ${Math.max(60, g)}, ${Math.max(40, bl)})`;
          ctx.fillRect(c * cw, h - (b + 1) * ch, Math.ceil(cw), Math.ceil(ch));
        }
      }
    }
  }
}

export function MediaEvidenceSection() {
  const { audioItems, imageItems } = useDataset();
  const [selectedAudioId, setSelectedAudioId] = useState<string | null>(null);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);

  const waveRef = useRef<HTMLCanvasElement>(null);
  const specRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const activeAudio = audioItems.find((a) => a.id === selectedAudioId) ?? audioItems[0] ?? null;
  const activeImage = imageItems.find((i) => i.id === selectedImageId) ?? imageItems[0] ?? null;

  useEffect(() => {
    setPlayProgress(0);
    setIsPlaying(false);
  }, [activeAudio?.id]);

  useEffect(() => {
    if (activeAudio) drawLightAudio(waveRef.current, specRef.current, activeAudio, playProgress);
  }, [activeAudio, playProgress]);

  const similarImages = useMemo(() => {
    if (!activeImage || imageItems.length <= 1) return [];
    return imageItems
      .filter((im) => im.id !== activeImage.id)
      .map((im) => ({
        item: im,
        similarity: Number(cosineSimilarity(activeImage.featureVec, im.featureVec).toFixed(3)),
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 3);
  }, [activeImage, imageItems]);

  // Strictly hide when zero audio or image files have been uploaded
  if (audioItems.length === 0 && imageItems.length === 0) return null;

  return (
    <section
      aria-label="Uploaded Audio and Camera-Trap Media"
      className="space-y-6 border-t border-[#E5E7EB] pt-12"
    >
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#111827] sm:text-3xl">
          Uploaded Field Media Previews
        </h2>
        <p className="mt-1 text-[15px] text-[#4B5563]">
          Inspect acoustic spectrograms, event timestamps, and camera-trap bounding boxes from your uploaded media files.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {activeAudio && (
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <AudioLines className="h-4 w-4 text-[#15803D]" />
                <h3 className="font-display text-xl font-semibold text-[#111827]">
                  Audio Recording ({audioItems.length})
                </h3>
              </div>
              <span className="font-mono text-xs text-[#4B5563]">
                SNR {activeAudio.snrDb} dB · {activeAudio.peakFreqHz} Hz
              </span>
            </div>

            <div className="mt-4 space-y-4">
              {audioItems.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {audioItems.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setSelectedAudioId(a.id)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium ${
                        a.id === activeAudio.id
                          ? 'bg-[#15803D] text-white'
                          : 'border border-[#E5E7EB] bg-[#F8F9F7] text-[#4B5563]'
                      }`}
                    >
                      {a.filename}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-[#111827]">{activeAudio.predictedSpecies}</div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-medium text-[#15803D]">
                    {(activeAudio.qualityScore * 100).toFixed(0)}% quality
                  </span>
                  {activeAudio.challenges.map((ch) => (
                    <span
                      key={ch}
                      className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-medium text-[#B45309]"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>

              <canvas
                ref={waveRef}
                width={640}
                height={92}
                className="w-full rounded-lg border border-[#E5E7EB]"
              />
              <canvas
                ref={specRef}
                width={640}
                height={108}
                className="w-full rounded-lg border border-[#E5E7EB]"
              />

              <div className="flex items-center gap-3 rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const el = audioRef.current;
                    if (!el) return;
                    if (el.paused) void el.play();
                    else el.pause();
                  }}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md bg-[#15803D] px-3 py-1.5 text-xs font-medium text-white"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <audio
                  ref={audioRef}
                  controls
                  src={activeAudio.url}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => {
                    setIsPlaying(false);
                    setPlayProgress(0);
                  }}
                  onTimeUpdate={(e) => {
                    const el = e.currentTarget;
                    if (el.duration > 0) setPlayProgress(el.currentTime / el.duration);
                  }}
                  className="h-8 min-w-0 flex-1"
                />
              </div>
            </div>
          </div>
        )}

        {activeImage && (
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-[#15803D]" />
                <h3 className="font-display text-xl font-semibold text-[#111827]">
                  Camera-Trap Frame ({imageItems.length})
                </h3>
              </div>
              <span className="font-mono text-xs text-[#4B5563]">
                Blur {activeImage.blurScore} · Brightness {activeImage.brightness}
              </span>
            </div>

            <div className="mt-4 space-y-4">
              {imageItems.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {imageItems.map((im) => (
                    <button
                      key={im.id}
                      type="button"
                      onClick={() => setSelectedImageId(im.id)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium ${
                        im.id === activeImage.id
                          ? 'bg-[#15803D] text-white'
                          : 'border border-[#E5E7EB] bg-[#F8F9F7] text-[#4B5563]'
                      }`}
                    >
                      {im.filename}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-[#111827]">{activeImage.predictedSpecies}</div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-medium text-[#15803D]">
                    {(activeImage.qualityScore * 100).toFixed(0)}% quality
                  </span>
                  {activeImage.challenges.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-medium text-[#B45309]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex justify-center overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-3">
                <div className="relative inline-block">
                  <img
                    src={activeImage.previewUrl}
                    alt={activeImage.filename}
                    className="block max-h-[260px] w-auto max-w-full rounded object-contain"
                  />
                  {activeImage.bboxes.length > 0 && (
                    <svg
                      viewBox="0 0 1 1"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      {activeImage.bboxes.map((box, idx) => (
                        <rect
                          key={idx}
                          x={box.x1}
                          y={box.y1}
                          width={Math.max(0.01, box.x2 - box.x1)}
                          height={Math.max(0.01, box.y2 - box.y1)}
                          fill="none"
                          stroke="#15803D"
                          strokeWidth={0.012}
                        />
                      ))}
                    </svg>
                  )}
                </div>
              </div>

              {similarImages.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {similarImages.map(({ item, similarity }) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedImageId(item.id)}
                      className="cursor-pointer rounded-lg border border-[#E5E7EB] bg-[#F8F9F7] p-1.5 text-left hover:border-[#15803D]"
                    >
                      <img
                        src={item.previewUrl}
                        alt={item.filename}
                        className="h-16 w-full rounded object-cover"
                      />
                      <div className="mt-1 truncate text-xs font-medium text-[#15803D]">
                        {(similarity * 100).toFixed(0)}% similar
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
