import { useEffect, useRef } from "react";
import relief from "../assets/nilgiris-relief.webp";
import { CELLS, MAIN_ROADS, MINOR_ROADS, PLACES } from "../data/nilgiris";
import { squares } from "../lib/geo";
import { loadImage, prefersStill } from "../lib/hooks";
import { animals, type NextWalk, type Survey } from "../lib/sim";
import { cn } from "../utils/cn";

type Props = {
  survey: Survey;
  /** Draw the animals nobody logged. */
  showAll?: boolean;
  /** Numbered squares to visit next. */
  walks?: NextWalk[];
  label: string;
  className?: string;
};

const roads = (lines: number[][]) => {
  const p = new Path2D();
  for (const l of lines) {
    p.moveTo(l[0] / 3000, l[1] / 3000);
    for (let i = 2; i < l.length; i += 2) p.lineTo(l[i] / 3000, l[i + 1] / 3000);
  }
  return p;
};

/**
 * The same square of the Nilgiris as the opening scene, seen from above.
 * Mist lies on every square the survey skipped.
 */
export function MapCanvas({ survey, showAll = false, walks, label, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const redraw = useRef<(p: Omit<Props, "label" | "className">) => void>(() => {});

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let live = true;
    let raf = 0;
    let image: HTMLImageElement | null = null;
    let props: Omit<Props, "label" | "className"> = { survey };
    let size = 0;
    let dpr = 1;
    let last = 0;
    const main = roads(MAIN_ROADS);
    const minor = roads(MINOR_ROADS);

    const veil = new Float32Array(CELLS * CELLS).fill(1);
    const dot = new Float32Array(animals.length);
    const wantVeil = new Float32Array(CELLS * CELLS);
    const wantDot = new Uint8Array(animals.length);
    let rings = 0;
    let pins = 0;

    const aim = () => {
      wantVeil.fill(props.showAll ? 0 : 1);
      if (props.walks) wantVeil.fill(0.86);
      for (const i of props.survey.visited) wantVeil[i] = 0;
      for (const w of props.walks ?? []) wantVeil[w.index] = 0;
      wantDot.fill(0);
      for (const i of props.survey.logged) wantDot[i] = 1;
    };

    const draw = () => {
      const S = size;
      const cell = S / CELLS;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, S, S);
      if (image) ctx.drawImage(image, 0, 0, S, S);
      else {
        ctx.fillStyle = "#2a5f50";
        ctx.fillRect(0, 0, S, S);
      }
      ctx.fillStyle = "rgba(10, 43, 38, 0.16)";
      ctx.fillRect(0, 0, S, S);

      // Mist over the squares nobody visited, snapped to pixels so no seams show.
      const snap = (n: number) => Math.round(n * cell * dpr) / dpr;
      ctx.fillStyle = "#e6edeb";
      for (let k = 0; k < veil.length; k++) {
        const v = veil[k];
        if (v < 0.01) continue;
        const { col, row } = squares[k];
        ctx.globalAlpha = v * 0.86;
        ctx.fillRect(snap(col), snap(row), snap(col + 1) - snap(col), snap(row + 1) - snap(row));
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.scale(S, S);
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.1 / S;
      ctx.stroke(minor);
      ctx.strokeStyle = "rgba(11, 42, 40, 0.82)";
      ctx.lineWidth = Math.max(3.2, S / 150) / S;
      ctx.stroke(main);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1.6, S / 300) / S;
      ctx.stroke(main);
      ctx.restore();

      const r = Math.max(1.75, S / 215);
      if (rings > 0.01) {
        ctx.globalAlpha = rings;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(1.1, S / 430);
        ctx.beginPath();
        for (let i = 0; i < animals.length; i++) {
          if (wantDot[i]) continue;
          const x = animals[i].u * S;
          const y = animals[i].v * S;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, 6.2832);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      const R = Math.max(2.6, S / 135);
      for (let i = 0; i < animals.length; i++) {
        if (dot[i] < 0.02) continue;
        const x = animals[i].u * S;
        const y = animals[i].v * S;
        const g = dot[i];
        ctx.beginPath();
        ctx.arc(x, y, (R + 1.2) * g, 0, 6.2832);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, R * g, 0, 6.2832);
        ctx.fillStyle = "#ff4183";
        ctx.fill();
      }

      const fs = Math.max(11.5, S / 47);
      ctx.font = `600 ${fs}px "Anek Latin", sans-serif`;
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      for (const [name, u, v] of PLACES) {
        if (props.walks && name === "Pykara") continue;
        const right = u > 0.8;
        const x = u * S + (right ? -8 : 8);
        const y = v * S;
        ctx.textAlign = right ? "right" : "left";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(246, 249, 247, 0.92)";
        ctx.strokeText(name, x, y);
        ctx.fillStyle = "#0b2a28";
        ctx.fillText(name, x, y);
        ctx.beginPath();
        ctx.arc(u * S, y, 2.6, 0, 6.2832);
        ctx.fill();
      }

      if (props.walks && pins > 0.01) {
        const box = cell;
        for (const w of props.walks) {
          const x = w.col * cell;
          const y = w.row * cell;
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "#0b2a28";
          ctx.strokeRect(x, y, box, box);
          const cx = x + box / 2;
          const cy = y - Math.max(12, S / 34);
          const pr = Math.max(11, S / 38) * pins;
          ctx.beginPath();
          ctx.arc(cx, cy, pr, 0, 6.2832);
          ctx.fillStyle = "#0b2a28";
          ctx.fill();
          ctx.font = `600 ${pr * 1.25}px "Anek Latin", sans-serif`;
          ctx.textAlign = "center";
          ctx.fillStyle = "#ffffff";
          ctx.fillText(String(w.rank), cx, cy + pr * 0.1);
        }
      }
    };

    const step = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - (last || now - 16)) / 1000);
      last = now;
      const k = prefersStill() ? 1 : 1 - Math.exp(-dt * 9);
      let busy = false;
      const toward = (from: number, to: number) => {
        const next = from + (to - from) * k;
        if (Math.abs(to - next) < 0.01) return to;
        busy = true;
        return next;
      };
      for (let i = 0; i < veil.length; i++) veil[i] = toward(veil[i], wantVeil[i]);
      for (let i = 0; i < dot.length; i++) dot[i] = toward(dot[i], wantDot[i]);
      rings = toward(rings, props.showAll ? 0.95 : 0);
      pins = toward(pins, props.walks ? 1 : 0);
      draw();
      if (busy) raf = requestAnimationFrame(step);
      else last = 0;
    };
    const kick = () => {
      if (!raf && live && size) raf = requestAnimationFrame(step);
    };

    const fit = () => {
      size = canvas.getBoundingClientRect().width;
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      canvas.width = canvas.height = Math.round(size * dpr);
      if (size) draw();
      kick();
    };

    redraw.current = (p) => {
      props = p;
      aim();
      kick();
    };
    aim();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    void loadImage(relief).then((img) => {
      image = img;
      kick();
    });
    void document.fonts?.ready.then(kick);

    return () => {
      live = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // The drawing loop reads later props through redraw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => redraw.current({ survey, showAll, walks }), [survey, showAll, walks]);

  return <canvas ref={ref} role="img" aria-label={label} className={cn("block aspect-square w-full", className)} />;
}
