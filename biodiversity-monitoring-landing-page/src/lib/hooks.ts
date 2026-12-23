import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { repeatSurvey, runSurvey, type Repeat, type Survey, type SurveySettings } from "./sim";

/* ------------------------------------------------------------------ */
/* Environment                                                         */
/* ------------------------------------------------------------------ */

const motionQuery = "(prefers-reduced-motion: reduce)";

export const prefersStill = () => window.matchMedia(motionQuery).matches;

export function useOnline() {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener("online", notify);
      window.addEventListener("offline", notify);
      return () => {
        window.removeEventListener("online", notify);
        window.removeEventListener("offline", notify);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}

/* ------------------------------------------------------------------ */
/* Scroll                                                              */
/* ------------------------------------------------------------------ */

/**
 * Plays a short rise on every [data-rise] element as it enters the viewport.
 * Content is visible by default, so nothing is lost if this never runs.
 */
export function useRise() {
  useEffect(() => {
    if (prefersStill() || !("IntersectionObserver" in window)) return;
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || seen.has(e.target)) continue;
        seen.add(e.target);
        io.unobserve(e.target);
        // Already well inside the screen, for example after a jump link.
        if (e.boundingClientRect.top < window.innerHeight * 0.55) continue;
        const order = Number((e.target as HTMLElement).dataset.rise) || 0;
        e.target.animate(
          [
            { opacity: 0, transform: "translateY(36px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 900, delay: 60 + order * 90, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" },
        );
      }
    });
    document.querySelectorAll("[data-rise]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/** True once the element has come into view. Used to start one-off drawings. */
export function useSeen<T extends Element>(margin = "0px 0px -20% 0px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin, seen]);
  return [ref, seen] as const;
}

/* ------------------------------------------------------------------ */
/* Images                                                              */
/* ------------------------------------------------------------------ */

const cache = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(src: string) {
  let hit = cache.get(src);
  if (!hit) {
    hit = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
    cache.set(src, hit);
  }
  return hit;
}

/* ------------------------------------------------------------------ */
/* Simulation state, shared by the lab, the next-walk map and the checks */
/* ------------------------------------------------------------------ */

export const DEFAULTS: SurveySettings = { reach: 0.42, sight: 0.55, seed: 18 };
export const REPEATS = 200;

export type Simulation = {
  settings: SurveySettings;
  survey: Survey;
  showAll: boolean;
  repeats: Repeat[];
  repeating: boolean;
  change: (next: Partial<SurveySettings>) => void;
  again: () => void;
  setShowAll: (on: boolean) => void;
  repeat: () => void;
};

export function useSimulation(): Simulation {
  const [settings, setSettings] = useState(DEFAULTS);
  const [showAll, setShowAll] = useState(false);
  const [repeats, setRepeats] = useState<Repeat[]>([]);
  const [repeating, setRepeating] = useState(false);
  const raf = useRef(0);
  const survey = useMemo(() => runSurvey(settings), [settings]);

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    setRepeating(false);
  }, []);

  const change = useCallback(
    (next: Partial<SurveySettings>) => {
      stop();
      setRepeats([]);
      setSettings((s) => ({ ...s, ...next }));
    },
    [stop],
  );

  const again = useCallback(() => {
    stop();
    setRepeats([]);
    setSettings((s) => ({ ...s, seed: s.seed + 1 }));
  }, [stop]);

  // A few surveys per frame, so the chart fills in while they run.
  const repeat = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const done: Repeat[] = [];
    setRepeats([]);
    setRepeating(true);
    const step = () => {
      const batch = prefersStill() ? REPEATS : 5;
      for (let i = 0; i < batch && done.length < REPEATS; i++) done.push(repeatSurvey(settings, done.length));
      setRepeats([...done]);
      if (done.length < REPEATS) raf.current = requestAnimationFrame(step);
      else setRepeating(false);
    };
    raf.current = requestAnimationFrame(step);
  }, [settings]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return { settings, survey, showAll, repeats, repeating, change, again, setShowAll, repeat };
}
