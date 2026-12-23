import { useEffect, useRef, useState } from "react";
import { useSeen } from "../lib/hooks";

const SECONDS = 3.6;
const LOW = 300;
const HIGH = 5000;

/** A whistled phrase: [start, length, curve of kHz over the note]. */
const NOTES: [number, number, (t: number) => number][] = [
  [0.28, 0.34, (t) => 2.5 + 0.9 * Math.sin(t * Math.PI)],
  [0.78, 0.2, (t) => 3.7 - 0.9 * t],
  [1.12, 0.52, (t) => 2.3 + 1.5 * t + 0.1 * Math.sin(t * 66)],
  [1.86, 0.16, () => 4.1],
  [2.1, 0.16, () => 3.4],
  [2.36, 0.72, (t) => 3.1 - 0.75 * t + 0.12 * Math.sin(t * 82)],
];

const swell = (t: number) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.6);

function paint(canvas: HTMLCanvasElement) {
  const W = (canvas.width = 720);
  const H = (canvas.height = 260);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const img = ctx.createImageData(W, H);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const hiss = Float32Array.from({ length: (W / 4) * H }, rnd);
  for (let x = 0; x < W; x++) {
    const t = (x / W) * SECONDS;
    for (let y = 0; y < H; y++) {
      const khz = (HIGH - (y / H) * (HIGH - LOW)) / 1000;
      let e = 0.1 * hiss[((x / 4) | 0) * H + y] + 0.2 * Math.exp(-(khz - 0.3) * 1.9);
      for (const [start, len, curve] of NOTES) {
        const k = (t - start) / len;
        if (k < 0 || k > 1.12) continue;
        const f = curve(Math.min(1, k));
        const a = k <= 1 ? swell(k) : 0.25 * (1 - (k - 1) / 0.12);
        e += a * Math.exp(-(((khz - f) / 0.085) ** 2));
        e += 0.32 * a * Math.exp(-(((khz - f * 2) / 0.1) ** 2));
        e += 0.2 * a * Math.exp(-(((khz - f) / 0.4) ** 2));
      }
      e = Math.min(1, e);
      // Understory green, through straw, to white at the loudest.
      const mix = (a: number, b: number, c: number) => (e < 0.55 ? a + (b - a) * (e / 0.55) : b + (c - b) * ((e - 0.55) / 0.45));
      const i = (y * W + x) * 4;
      img.data[i] = mix(8, 150, 252);
      img.data[i + 1] = mix(34, 190, 253);
      img.data[i + 2] = mix(30, 128, 240);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function sing(done: () => void) {
  const audio = new AudioContext();
  const now = audio.currentTime + 0.05;
  const out = audio.createGain();
  out.gain.value = 0.16;
  out.connect(audio.destination);
  for (const [start, len, curve] of NOTES) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const steps = 160;
    const f = Float32Array.from({ length: steps }, (_, i) => curve(i / (steps - 1)) * 1000);
    const g = Float32Array.from({ length: steps }, (_, i) => swell(i / (steps - 1)));
    osc.frequency.setValueCurveAtTime(f, now + start, len);
    gain.gain.setValueCurveAtTime(g, now + start, len);
    osc.connect(gain).connect(out);
    osc.start(now + start);
    osc.stop(now + start + len);
  }
  const id = window.setTimeout(done, SECONDS * 1000);
  return () => {
    window.clearTimeout(id);
    void audio.close();
  };
}

/** Spectrogram and sound come from the same note list, so what you hear is what is drawn. */
export function Call() {
  const [ref, seen] = useSeen<HTMLDivElement>("200px");
  const canvas = useRef<HTMLCanvasElement>(null);
  const head = useRef<HTMLSpanElement>(null);
  const stop = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (seen && canvas.current) paint(canvas.current);
  }, [seen]);
  useEffect(() => () => stop.current?.(), []);

  const end = () => {
    stop.current?.();
    stop.current = null;
    head.current?.getAnimations().forEach((a) => a.cancel());
    setPlaying(false);
  };

  const play = () => {
    if (playing) return end();
    setPlaying(true);
    stop.current = sing(end);
    head.current?.animate(
      [
        { left: "0%", opacity: 1 },
        { left: "100%", opacity: 1 },
      ],
      { duration: SECONDS * 1000, easing: "linear" },
    );
  };

  return (
    <div ref={ref} className="relative h-full min-h-[11rem] overflow-hidden rounded-[0.35rem] bg-understory">
      <canvas
        ref={canvas}
        role="img"
        aria-label="Spectrogram of a six-note whistle between 2 and 4 kilohertz"
        className="absolute inset-0 size-full"
      />
      <span ref={head} aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-tape opacity-0" />
      <button
        type="button"
        onClick={play}
        className="btn absolute bottom-3 left-3 min-h-[2.75rem] bg-paper px-4 text-ink hover:bg-white focus-visible:rounded-[0.8rem] focus-visible:outline-white"
      >
        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor" aria-hidden>
          {playing ? <path d="M3 3h10v10H3z" /> : <path d="M3.5 1.8v12.4L14 8z" />}
        </svg>
        {playing ? "Stop" : "Play the call"}
      </button>
    </div>
  );
}
