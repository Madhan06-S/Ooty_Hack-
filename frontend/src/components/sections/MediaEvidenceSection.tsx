import { useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Camera, Pause, Play, UploadCloud } from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';
import { cosineSimilarity } from '../../lib/platformAnalyzer';
import type { UploadedAudioItem } from '../../types/platform';

function drawAudio(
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
      ctx.fillStyle = '#0B0E0C';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#1E2722';
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      ctx.strokeStyle = '#4E8C6E';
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

      ctx.fillStyle = '#C89B3C';
      item.events.forEach((ev) => {
        const x = (ev.timeSec / Math.max(item.durationSec, 0.01)) * w;
        ctx.fillRect(x - 1, 0, 2, h);
      });

      if (playProgress > 0) {
        const px = Math.min(1, Math.max(0, playProgress)) * w;
        ctx.fillStyle = '#F2EFE9';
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
          const r = val > 0.65 ? Math.round(180 + val * 70) : Math.round(18 + val * 60);
          const g = Math.round(28 + val * 145);
          const bl = Math.round(25 + val * 80);
          ctx.fillStyle = `rgb(${Math.min(255, r)}, ${Math.min(255, g)}, ${Math.min(255, bl)})`;
          ctx.fillRect(c * cw, h - (b + 1) * ch, Math.ceil(cw), Math.ceil(ch));
        }
      }
    }
  }
}

export function MediaEvidenceSection() {
  const { audioItems, imageItems, uploadMixedFiles, busy } = useDataset();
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
    if (activeAudio) drawAudio(waveRef.current, specRef.current, activeAudio, playProgress);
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

  const onFilePick = (files: FileList | null) => {
    if (!files?.length) return;
    void uploadMixedFiles(Array.from(files));
  };

  return (
    <section
      id="sec-media"
      aria-label="Audio Recordings and Camera-Trap Frames"
      className="scroll-mt-20 space-y-6 border-t border-[#252E29] pt-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="font-mono text-xs tracking-widest text-[#8E9791] uppercase">
            04 / Field Audio &amp; Camera-Trap Evidence
          </div>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#F2EFE9] sm:text-3xl">
            Acoustic Waveforms, Spectrograms &amp; Visual Detections
          </h2>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#252E29] bg-[#131815] px-4 py-2 text-xs font-medium text-[#F2EFE9] transition-colors hover:border-[#4E8C6E]">
          <UploadCloud className="h-4 w-4 text-[#4E8C6E]" />
          <span>{busy ? 'Processing...' : 'Add WAV / MP3 or JPG / PNG'}</span>
          <input
            type="file"
            multiple
            accept="audio/*,.wav,.mp3,.ogg,.flac,image/*,.jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => onFilePick(e.target.files)}
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Audio Inspector Card */}
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <div className="flex items-center justify-between gap-2 border-b border-[#252E29] pb-3">
            <div className="flex items-center gap-2">
              <AudioLines className="h-4 w-4 text-[#4E8C6E]" />
              <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
                Audio Analysis ({audioItems.length})
              </h3>
            </div>
            {activeAudio && (
              <span className="font-mono text-xs text-[#C89B3C]">
                SNR {activeAudio.snrDb} dB · {activeAudio.peakFreqHz} Hz
              </span>
            )}
          </div>

          {!activeAudio ? (
            <p className="mt-6 text-sm text-[#8E9791]">
              No WAV or MP3 files attached yet. Use &ldquo;Add WAV / MP3 or JPG / PNG&rdquo; above to inspect waveforms, spectrograms, and acoustic events.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {audioItems.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {audioItems.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setSelectedAudioId(a.id)}
                      className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs ${
                        a.id === activeAudio.id
                          ? 'bg-[#4E8C6E] text-[#0B0E0C]'
                          : 'border border-[#252E29] bg-[#0B0E0C] text-[#B4BBB6]'
                      }`}
                    >
                      {a.filename}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-sm font-semibold text-[#F2EFE9]">
                  {activeAudio.predictedSpecies}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded bg-[#0B0E0C] px-2 py-0.5 font-mono text-xs text-[#4E8C6E]">
                    {(activeAudio.confidence * 100).toFixed(0)}% conf
                  </span>
                  {activeAudio.challenges.map((ch) => (
                    <span
                      key={ch}
                      className="rounded border border-[#C89B3C]/40 bg-[#C89B3C]/10 px-2 py-0.5 text-xs text-[#C89B3C]"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>

              <canvas
                ref={waveRef}
                width={640}
                height={96}
                className="w-full rounded-lg border border-[#252E29]"
              />
              <canvas
                ref={specRef}
                width={640}
                height={110}
                className="w-full rounded-lg border border-[#252E29]"
              />

              <div className="flex items-center gap-3 rounded-lg border border-[#252E29] bg-[#0B0E0C] p-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const el = audioRef.current;
                    if (!el) return;
                    if (el.paused) void el.play();
                    else el.pause();
                  }}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded bg-[#4E8C6E] px-2.5 py-1 text-xs font-semibold text-[#0B0E0C]"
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

              {activeAudio.events.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {activeAudio.events.map((ev) => (
                    <button
                      key={`${ev.timeSec}-${ev.label}`}
                      type="button"
                      onClick={() => {
                        if (audioRef.current) {
                          audioRef.current.currentTime = ev.timeSec;
                          void audioRef.current.play();
                        }
                      }}
                      className="cursor-pointer rounded border border-[#252E29] bg-[#0B0E0C] px-2.5 py-1 font-mono text-xs text-[#F2EFE9] hover:border-[#4E8C6E]"
                    >
                      {ev.timeSec}s · {ev.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Camera-Trap Frame Inspector Card */}
        <div className="rounded-xl border border-[#252E29] bg-[#131815] p-6">
          <div className="flex items-center justify-between gap-2 border-b border-[#252E29] pb-3">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-[#4E8C6E]" />
              <h3 className="font-display text-xl font-semibold text-[#F2EFE9]">
                Camera-Trap Frames ({imageItems.length})
              </h3>
            </div>
            {activeImage && (
              <span className="font-mono text-xs text-[#4E8C6E]">
                Blur {activeImage.blurScore} · Bright {activeImage.brightness}
              </span>
            )}
          </div>

          {!activeImage ? (
            <p className="mt-6 text-sm text-[#8E9791]">
              No JPG or PNG photos attached yet. Use &ldquo;Add WAV / MP3 or JPG / PNG&rdquo; above to inspect bounding boxes, blur/darkness quality checks, and visual similarity retrieval.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {imageItems.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {imageItems.map((im) => (
                    <button
                      key={im.id}
                      type="button"
                      onClick={() => setSelectedImageId(im.id)}
                      className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs ${
                        im.id === activeImage.id
                          ? 'bg-[#4E8C6E] text-[#0B0E0C]'
                          : 'border border-[#252E29] bg-[#0B0E0C] text-[#B4BBB6]'
                      }`}
                    >
                      {im.filename}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-sm font-semibold text-[#F2EFE9]">
                  {activeImage.predictedSpecies}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded bg-[#0B0E0C] px-2 py-0.5 font-mono text-xs text-[#4E8C6E]">
                    {(activeImage.confidence * 100).toFixed(0)}% conf
                  </span>
                  {activeImage.challenges.map((c) => (
                    <span
                      key={c}
                      className="rounded border border-[#C89B3C]/40 bg-[#C89B3C]/10 px-2 py-0.5 text-xs text-[#C89B3C]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex justify-center overflow-hidden rounded-lg border border-[#252E29] bg-[#0B0E0C] p-2">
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
                          stroke="#4E8C6E"
                          strokeWidth={0.01}
                        />
                      ))}
                    </svg>
                  )}
                </div>
              </div>

              {similarImages.length > 0 && (
                <div>
                  <div className="mb-2 text-xs font-medium text-[#8E9791]">
                    Similar Uploaded Frames
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {similarImages.map(({ item, similarity }) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedImageId(item.id)}
                        className="cursor-pointer rounded border border-[#252E29] bg-[#0B0E0C] p-1.5 text-left hover:border-[#4E8C6E]"
                      >
                        <img
                          src={item.previewUrl}
                          alt={item.filename}
                          className="h-16 w-full rounded object-cover"
                        />
                        <div className="mt-1 truncate font-mono text-[10px] text-[#4E8C6E]">
                          {(similarity * 100).toFixed(0)}% match
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
