import { useEffect, useRef, useState } from 'react';
import { AudioLines, Pause, Play, UploadCloud } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { useDataset } from '../context/DatasetContext';
import type { UploadedAudioItem } from '../types/platform';

function drawAudioCanvases(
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
      ctx.lineWidth = 1;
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

export function AudioIntelligencePage() {
  const { audioItems, uploadMixedFiles, busy } = useDataset();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);

  const waveRef = useRef<HTMLCanvasElement>(null);
  const specRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const active = audioItems.find((a) => a.id === selectedId) ?? audioItems[0] ?? null;

  useEffect(() => {
    setPlayProgress(0);
    setIsPlaying(false);
  }, [active?.id]);

  useEffect(() => {
    if (active) drawAudioCanvases(waveRef.current, specRef.current, active, playProgress);
  }, [active, playProgress]);

  const onFilePick = (files: FileList | null) => {
    if (!files?.length) return;
    void uploadMixedFiles(Array.from(files));
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
    } else {
      el.pause();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F2EFE9]">
            Audio Intelligence
          </h1>
          <p className="mt-1 text-[15px] text-[#B4BBB6]">
            Upload WAV or MP3 field recordings for bandpass waveform analysis, live spectrogram, event markers, and noise detection.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#4E8C6E] px-4 py-2 text-[14px] font-medium text-[#0B0E0C] transition-colors hover:bg-[#5FA582]">
          <UploadCloud className="h-4 w-4" />
          <span>{busy ? 'Analyzing...' : 'Upload WAV / MP3'}</span>
          <input
            type="file"
            multiple
            accept="audio/*,.wav,.mp3,.ogg,.flac"
            className="hidden"
            onChange={(e) => onFilePick(e.target.files)}
          />
        </label>
      </div>

      {!active ? (
        <EmptyState
          title="No audio recordings uploaded yet"
          highlights={[
            'Waveform & Live Playhead',
            '100–7,500 Hz Spectrogram',
            'Acoustic Burst Markers',
            'Rain / Wind SNR Gate',
          ]}
          description="Upload WAV or MP3 wildlife recordings above or via Dataset Management to inspect live waveforms, spectrograms, SNR gating, and acoustic events."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-2 rounded-xl border border-[#252E29] bg-[#131815] p-4 lg:col-span-4">
            <h2 className="font-display text-lg font-semibold text-[#F2EFE9]">
              Uploaded Clips ({audioItems.length})
            </h2>
            <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
              {audioItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg border p-3 text-left transition-colors ${
                    item.id === active.id
                      ? 'border-[#4E8C6E] bg-[#19201C]'
                      : 'border-[#252E29] bg-[#0B0E0C] hover:border-[#4E8C6E]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <AudioLines className="h-4 w-4 shrink-0 text-[#4E8C6E]" />
                      <span className="truncate font-mono text-xs font-semibold text-[#F2EFE9]">
                        {item.filename}
                      </span>
                    </div>
                    <div className="mt-1 truncate text-xs text-[#8E9791]">
                      {item.predictedSpecies}
                    </div>
                  </div>
                  <span className="ml-2 shrink-0 font-mono text-xs text-[#F2EFE9]">
                    {(item.confidence * 100).toFixed(0)}%
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-5 rounded-xl border border-[#252E29] bg-[#131815] p-6 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#252E29] pb-4">
              <div>
                <div className="font-mono text-xs text-[#8E9791]">{active.id}</div>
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
                    {active.status} · {(active.confidence * 100).toFixed(1)}% confidence
                  </span>
                  {active.challenges.map((ch) => (
                    <span
                      key={ch}
                      className="rounded border border-[#C89B3C]/40 bg-[#C89B3C]/10 px-2.5 py-0.5 text-xs text-[#C89B3C]"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 text-right font-mono text-xs">
                <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] px-3 py-2">
                  <div className="text-[#8E9791]">SNR</div>
                  <div className="mt-0.5 text-sm font-semibold text-[#F2EFE9]">{active.snrDb} dB</div>
                </div>
                <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] px-3 py-2">
                  <div className="text-[#8E9791]">Peak Hz</div>
                  <div className="mt-0.5 text-sm font-semibold text-[#F2EFE9]">{active.peakFreqHz} Hz</div>
                </div>
                <div className="rounded-lg border border-[#252E29] bg-[#0B0E0C] px-3 py-2">
                  <div className="text-[#8E9791]">Duration</div>
                  <div className="mt-0.5 text-sm font-semibold text-[#F2EFE9]">{active.durationSec}s</div>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs text-[#8E9791]">
                <span>Amplitude Waveform &amp; Acoustic Event Markers</span>
                <span className="font-mono">Sage = Amplitude · Ochre = Event</span>
              </div>
              <canvas
                ref={waveRef}
                width={760}
                height={116}
                className="w-full rounded-lg border border-[#252E29]"
              />
            </div>

            <div>
              <div className="mb-1.5 text-xs font-medium text-[#8E9791]">
                Frequency Spectrogram (100–7,500 Hz Bioacoustic Band)
              </div>
              <canvas
                ref={specRef}
                width={760}
                height={140}
                className="w-full rounded-lg border border-[#252E29]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#252E29] bg-[#0B0E0C] p-3">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-[#4E8C6E] px-3 py-1.5 text-xs font-semibold text-[#0B0E0C] hover:bg-[#5FA582]"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play Clip'}</span>
              </button>
              <audio
                ref={audioRef}
                controls
                src={active.url}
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
                className="min-w-[200px] flex-1"
              />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#F2EFE9]">
                Detected Acoustic Events ({active.events.length}) — Click to Jump &amp; Play
              </h3>
              {active.events.length === 0 ? (
                <p className="mt-1 text-[14px] text-[#8E9791]">
                  No discrete energy bursts detected above the noise floor.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {active.events.map((ev) => (
                    <button
                      key={`${ev.timeSec}-${ev.label}`}
                      type="button"
                      onClick={() => {
                        if (audioRef.current) {
                          audioRef.current.currentTime = ev.timeSec;
                          void audioRef.current.play();
                        }
                      }}
                      className="cursor-pointer rounded-lg border border-[#252E29] bg-[#0B0E0C] px-3 py-1.5 font-mono text-xs text-[#F2EFE9] transition-colors hover:border-[#4E8C6E]"
                    >
                      {ev.timeSec}s · {ev.label} ({(ev.strength * 100).toFixed(0)}%)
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
