import { useEffect, useRef, useState } from "react";

interface AudioAnalysisResult {
  filename: string;
  durationSec: number;
  sampleRate: number;
  rmsDb: number;
  snrDb: number;
  peakFreqHz: number;
  clippedPct: number;
  noiseFlag: boolean;
  overlapEventCount: number;
  qualityScore: number;
  source: "python-backend" | "browser-dsp";
  waveform: number[];
  spectrogram: number[][];
  eventTimesSec: number[];
}

interface ImageAnalysisResult {
  filename: string;
  width: number;
  height: number;
  blurVariance: number;
  brightness: number;
  qualityScore: number;
  lowQualityFlag: boolean;
  yoloAvailable: boolean;
  previewUrl: string;
  source: "python-backend" | "browser-cv";
}

function drawWaveformAndSpec(
  waveCanvas: HTMLCanvasElement | null,
  specCanvas: HTMLCanvasElement | null,
  res: AudioAnalysisResult
) {
  if (waveCanvas) {
    const ctx = waveCanvas.getContext("2d");
    if (ctx) {
      const w = waveCanvas.width;
      const h = waveCanvas.height;
      ctx.fillStyle = "#f6f9f7";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#0b2a28";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const mid = h / 2;
      res.waveform.forEach((amp, i) => {
        const x = (i / Math.max(res.waveform.length - 1, 1)) * w;
        const barH = amp * (h * 0.44);
        ctx.moveTo(x, mid - barH);
        ctx.lineTo(x, mid + barH);
      });
      ctx.stroke();

      // Event markers
      ctx.fillStyle = "#ff4183";
      res.eventTimesSec.forEach((t) => {
        const x = (t / Math.max(res.durationSec, 0.01)) * w;
        ctx.fillRect(x - 1, 0, 2, h);
      });
    }
  }

  if (specCanvas && res.spectrogram.length > 0) {
    const ctx = specCanvas.getContext("2d");
    if (ctx) {
      const w = specCanvas.width;
      const h = specCanvas.height;
      const cols = res.spectrogram.length;
      const bins = res.spectrogram[0].length;
      const cw = w / Math.max(cols, 1);
      const ch = h / Math.max(bins, 1);
      for (let c = 0; c < cols; c++) {
        for (let b = 0; b < bins; b++) {
          const val = res.spectrogram[c][b];
          const g = Math.round(35 + val * 185);
          const r = val > 0.72 ? Math.round(120 + (val - 0.72) * 480) : Math.round(12 + val * 55);
          const bl = Math.round(38 + val * 90);
          ctx.fillStyle = `rgb(${Math.min(255, r)}, ${Math.min(255, g)}, ${Math.min(255, bl)})`;
          ctx.fillRect(c * cw, h - (b + 1) * ch, Math.ceil(cw), Math.ceil(ch));
        }
      }
    }
  }
}

export function MediaAnalyzerPanel() {
  const [audioRes, setAudioRes] = useState<AudioAnalysisResult | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioErr, setAudioErr] = useState<string | null>(null);
  const [audioBusy, setAudioBusy] = useState(false);

  const [imgRes, setImgRes] = useState<ImageAnalysisResult | null>(null);
  const [imgErr, setImgErr] = useState<string | null>(null);
  const [imgBusy, setImgBusy] = useState(false);

  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const specCanvasRef = useRef<HTMLCanvasElement>(null);
  const audioElRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRes) {
      drawWaveformAndSpec(waveCanvasRef.current, specCanvasRef.current, audioRes);
    }
  }, [audioRes]);

  const handleAudioUpload = async (file: File) => {
    setAudioErr(null);
    setAudioBusy(true);
    try {
      const objUrl = URL.createObjectURL(file);
      setAudioUrl(objUrl);

      const arrayBuf = await file.arrayBuffer();
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const actx = new AudioCtx();
      const decoded = await actx.decodeAudioData(arrayBuf.slice(0));
      const ch = decoded.getChannelData(0);
      const sr = decoded.sampleRate;
      const durationSec = decoded.duration;

      // Downsample waveform into 180 columns
      const cols = 180;
      const step = Math.max(1, Math.floor(ch.length / cols));
      const waveform: number[] = [];
      const colRms: number[] = [];
      let clipped = 0;

      for (let i = 0; i < cols; i++) {
        const start = i * step;
        const end = Math.min(ch.length, start + step);
        let maxAbs = 0;
        let sq = 0;
        for (let k = start; k < end; k++) {
          const v = Math.abs(ch[k]);
          if (v > 0.985) clipped++;
          if (v > maxAbs) maxAbs = v;
          sq += ch[k] * ch[k];
        }
        waveform.push(maxAbs);
        colRms.push(Math.sqrt(sq / Math.max(end - start, 1)));
      }

      const sortedRms = [...colRms].sort((a, b) => a - b);
      const noiseFloor = Math.max(sortedRms[Math.floor(sortedRms.length * 0.15)] ?? 1e-5, 1e-5);
      const peakSig = Math.max(sortedRms[Math.floor(sortedRms.length * 0.9)] ?? 1e-4, 1e-5);
      const browserSnr = Number((20 * Math.log10(peakSig / noiseFloor)).toFixed(2));
      const overallRms = Math.sqrt(colRms.reduce((a, b) => a + b * b, 0) / Math.max(colRms.length, 1));
      const rmsDb = Number((20 * Math.log10(Math.max(overallRms, 1e-5))).toFixed(1));
      const clippedPct = Number(((clipped / Math.max(ch.length, 1)) * 100).toFixed(2));

      // Detect active energy bursts
      const eventThresh = noiseFloor * 2.8;
      const eventTimesSec: number[] = [];
      let inEvent = false;
      colRms.forEach((v, idx) => {
        if (v > eventThresh && !inEvent) {
          inEvent = true;
          eventTimesSec.push(Number(((idx / cols) * durationSec).toFixed(2)));
        } else if (v <= eventThresh * 0.7) {
          inEvent = false;
        }
      });

      // Lightweight spectral band matrix (36 time cols x 24 frequency bands) via zero-crossing & windowed DFT
      const specCols = 42;
      const bins = 24;
      const winSize = 128;
      const spectrogram: number[][] = [];
      let peakBin = 4;
      let peakPower = 0;

      for (let c = 0; c < specCols; c++) {
        const offset = Math.min(Math.max(0, ch.length - winSize - 1), Math.floor((c / specCols) * ch.length));
        const colBins: number[] = [];
        for (let b = 0; b < bins; b++) {
          const k = b + 1;
          let re = 0;
          let im = 0;
          for (let n = 0; n < winSize; n++) {
            const angle = (2 * Math.PI * k * n) / winSize;
            re += ch[offset + n] * Math.cos(angle);
            im -= ch[offset + n] * Math.sin(angle);
          }
          const mag = Math.sqrt(re * re + im * im) / winSize;
          if (mag > peakPower) {
            peakPower = mag;
            peakBin = k;
          }
          colBins.push(Math.min(1, Math.log1p(mag * 45) / 2.2));
        }
        spectrogram.push(colBins);
      }

      const estPeakHz = Math.round((peakBin / winSize) * sr);
      let finalSnr = browserSnr;
      let finalQuality = Math.min(1, Math.max(0, (browserSnr + 5) / 35));
      let finalPeakHz = estPeakHz;
      let noiseFlag = browserSnr < 3.0;
      let source: "python-backend" | "browser-dsp" = "browser-dsp";

      try {
        const fd = new FormData();
        fd.append("file", file);
        const resp = await fetch("/api/datasets/media-analyze", { method: "POST", body: fd });
        if (resp.ok) {
          const backend = await resp.json();
          if (typeof backend.audio_snr_db === "number") finalSnr = backend.audio_snr_db;
          if (typeof backend.audio_quality === "number") finalQuality = backend.audio_quality;
          if (typeof backend.f0_median_hz === "number") finalPeakHz = Math.round(backend.f0_median_hz);
          if (typeof backend.environmental_noise_flag === "boolean") noiseFlag = backend.environmental_noise_flag;
          source = "python-backend";
        }
      } catch {
        // Offline DSP metrics used
      }

      setAudioRes({
        filename: file.name,
        durationSec: Number(durationSec.toFixed(2)),
        sampleRate: sr,
        rmsDb,
        snrDb: finalSnr,
        peakFreqHz: finalPeakHz,
        clippedPct,
        noiseFlag,
        overlapEventCount: eventTimesSec.length,
        qualityScore: Number(finalQuality.toFixed(3)),
        source,
        waveform,
        spectrogram,
        eventTimesSec,
      });
      await actx.close();
    } catch (e) {
      setAudioErr(e instanceof Error ? e.message : "Could not decode audio file. Upload WAV or MP3.");
    } finally {
      setAudioBusy(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    setImgErr(null);
    setImgBusy(true);
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error("Could not decode image."));
        img.src = url;
      });

      const canvas = document.createElement("canvas");
      const maxDim = 256;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(16, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(16, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      let blurVar = 0;
      let brightness = 120;

      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const gray = new Float32Array(canvas.width * canvas.height);
        let bSum = 0;
        for (let i = 0; i < gray.length; i++) {
          const g = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
          gray[i] = g;
          bSum += g;
        }
        brightness = bSum / gray.length;

        // Discrete Laplacian variance
        let lapSum = 0;
        let lapSq = 0;
        let nLap = 0;
        for (let y = 1; y < canvas.height - 1; y++) {
          for (let x = 1; x < canvas.width - 1; x++) {
            const idx = y * canvas.width + x;
            const l = gray[idx - 1] + gray[idx + 1] + gray[idx - canvas.width] + gray[idx + canvas.width] - 4 * gray[idx];
            lapSum += l;
            lapSq += l * l;
            nLap++;
          }
        }
        const meanL = lapSum / Math.max(nLap, 1);
        blurVar = lapSq / Math.max(nLap, 1) - meanL * meanL;
      }

      let quality = Math.min(1, 0.65 * Math.min(1, blurVar / 300) + 0.35 * (1 - Math.abs(brightness - 127) / 127));
      let lowQual = blurVar < 45 || brightness < 28 || brightness > 230;
      let yoloAvail = false;
      let source: "python-backend" | "browser-cv" = "browser-cv";

      try {
        const fd = new FormData();
        fd.append("file", file);
        const resp = await fetch("/api/datasets/media-analyze", { method: "POST", body: fd });
        if (resp.ok) {
          const backend = await resp.json();
          if (typeof backend.image_blur_score === "number") blurVar = backend.image_blur_score;
          if (typeof backend.image_quality === "number") quality = backend.image_quality;
          if (typeof backend.low_quality_flag === "boolean") lowQual = backend.low_quality_flag;
          yoloAvail = Boolean(backend.yolo_available);
          source = "python-backend";
        }
      } catch {
        // Offline browser image QA
      }

      setImgRes({
        filename: file.name,
        width: img.naturalWidth,
        height: img.naturalHeight,
        blurVariance: Number(blurVar.toFixed(1)),
        brightness: Number(brightness.toFixed(1)),
        qualityScore: Number(quality.toFixed(3)),
        lowQualityFlag: lowQual,
        yoloAvailable: yoloAvail,
        previewUrl: url,
        source,
      });
    } catch (e) {
      setImgErr(e instanceof Error ? e.message : "Could not read image frame.");
    } finally {
      setImgBusy(false);
    }
  };

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2">
      {/* Audio QA & Spectrogram Inspector */}
      <div className="flex flex-col justify-between rounded-[0.45rem] border border-ink/15 bg-paper p-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-xs font-semibold text-tape-deep uppercase">
                Audio Intelligence (WAV / MP3)
              </div>
              <h3 className="type-heading mt-1">Inspect a single field recording</h3>
            </div>
            {audioRes && (
              <button
                type="button"
                onClick={() => {
                  setAudioRes(null);
                  setAudioUrl(null);
                }}
                className="btn btn-line min-h-[2.2rem] px-3 text-xs"
              >
                Clear audio
              </button>
            )}
          </div>
          <p className="mt-2 text-sm text-soft">
            Computes signal-to-noise ratio (SNR), clipped samples, energy bursts, and spectrogram locally before feeding
            species classification.
          </p>

          <label className="mt-4 flex cursor-pointer items-center justify-center rounded-[0.4rem] border border-dashed border-ink/30 bg-mist/60 px-4 py-4 text-sm font-semibold hover:border-ink">
            <input
              type="file"
              accept="audio/*,.wav,.mp3,.ogg,.flac"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleAudioUpload(f);
              }}
            />
            {audioBusy ? "Decoding waveform & FFT..." : "Choose WAV / MP3 recording"}
          </label>
          {audioErr && <p className="mt-2 text-sm font-semibold text-tape-deep">{audioErr}</p>}
        </div>

        {!audioRes ? (
          <div className="mt-4 rounded-[0.35rem] border border-ink/10 bg-mist/40 px-4 py-5 text-sm text-soft">
            No audio recording loaded. Upload any WAV/MP3 clip to inspect waveform, frequency bands, SNR noise gating,
            and event markers.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="font-mono">{audioRes.filename}</span>
              <span
                className={`rounded px-2 py-0.5 ${
                  audioRes.noiseFlag ? "bg-tape/20 text-tape-deep" : "bg-shola text-mist"
                }`}
              >
                {audioRes.noiseFlag ? "ENVIRONMENTAL NOISE FLAG (SNR < 3 dB)" : "CLEAR SIGNAL"}
              </span>
            </div>

            <canvas ref={waveCanvasRef} width={520} height={84} className="w-full rounded border border-ink/12" />
            <canvas ref={specCanvasRef} width={520} height={90} className="w-full rounded border border-ink/12" />

            {audioUrl && <audio ref={audioElRef} controls src={audioUrl} className="h-9 w-full" />}

            <dl className="grid grid-cols-2 gap-3 border-t border-ink/12 pt-3 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-soft">SNR</dt>
                <dd className="font-mono font-semibold">{audioRes.snrDb} dB</dd>
              </div>
              <div>
                <dt className="text-xs text-soft">Peak / F0</dt>
                <dd className="font-mono font-semibold">{audioRes.peakFreqHz} Hz</dd>
              </div>
              <div>
                <dt className="text-xs text-soft">Acoustic Events</dt>
                <dd className="font-mono font-semibold">{audioRes.overlapEventCount} bursts</dd>
              </div>
              <div>
                <dt className="text-xs text-soft">Quality Score</dt>
                <dd className="font-mono font-semibold">{(audioRes.qualityScore * 100).toFixed(0)}%</dd>
              </div>
            </dl>
            {audioRes.eventTimesSec.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-soft">Jump to event:</span>
                {audioRes.eventTimesSec.slice(0, 6).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      if (audioElRef.current) {
                        audioElRef.current.currentTime = t;
                        void audioElRef.current.play();
                      }
                    }}
                    className="rounded border border-ink/20 bg-mist px-2 py-0.5 font-mono hover:border-ink"
                  >
                    {t}s
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Camera-Trap Image QA Inspector */}
      <div className="flex flex-col justify-between rounded-[0.45rem] border border-ink/15 bg-paper p-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-xs font-semibold text-tape-deep uppercase">
                Image Intelligence (Camera Trap)
              </div>
              <h3 className="type-heading mt-1">Inspect a camera-trap frame</h3>
            </div>
            {imgRes && (
              <button
                type="button"
                onClick={() => setImgRes(null)}
                className="btn btn-line min-h-[2.2rem] px-3 text-xs"
              >
                Clear frame
              </button>
            )}
          </div>
          <p className="mt-2 text-sm text-soft">
            Measures Laplacian blur variance, exposure/brightness, and frame usability before OpenCLIP + YOLOv11n inference.
          </p>

          <label className="mt-4 flex cursor-pointer items-center justify-center rounded-[0.4rem] border border-dashed border-ink/30 bg-mist/60 px-4 py-4 text-sm font-semibold hover:border-ink">
            <input
              type="file"
              accept="image/*,.jpg,.jpeg,.png,.webp"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImageUpload(f);
              }}
            />
            {imgBusy ? "Evaluating sharpness & exposure..." : "Choose camera-trap image"}
          </label>
          {imgErr && <p className="mt-2 text-sm font-semibold text-tape-deep">{imgErr}</p>}
        </div>

        {!imgRes ? (
          <div className="mt-4 rounded-[0.35rem] border border-ink/10 bg-mist/40 px-4 py-5 text-sm text-soft">
            No camera-trap image loaded. Upload any JPG/PNG/WEBP frame to check sharpness, lighting QA, and model readiness.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="font-mono">
                {imgRes.filename} ({imgRes.width}×{imgRes.height})
              </span>
              <span
                className={`rounded px-2 py-0.5 ${
                  imgRes.lowQualityFlag ? "bg-tape/20 text-tape-deep" : "bg-shola text-mist"
                }`}
              >
                {imgRes.lowQualityFlag ? "LOW QUALITY / BLURRY FRAME" : "QA PASSED"}
              </span>
            </div>

            <img
              src={imgRes.previewUrl}
              alt={`Uploaded camera frame ${imgRes.filename}`}
              className="max-h-48 w-full rounded border border-ink/12 object-cover"
            />

            <dl className="grid grid-cols-2 gap-3 border-t border-ink/12 pt-3 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-soft">Blur Variance</dt>
                <dd className="font-mono font-semibold">{imgRes.blurVariance}</dd>
              </div>
              <div>
                <dt className="text-xs text-soft">Brightness</dt>
                <dd className="font-mono font-semibold">{imgRes.brightness}</dd>
              </div>
              <div>
                <dt className="text-xs text-soft">Quality Score</dt>
                <dd className="font-mono font-semibold">{(imgRes.qualityScore * 100).toFixed(0)}%</dd>
              </div>
              <div>
                <dt className="text-xs text-soft">Engine</dt>
                <dd className="font-mono font-semibold">{imgRes.source === "python-backend" ? "Python CV/YOLO" : "Browser QA"}</dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}

