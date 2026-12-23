import { CELLS } from "../data/nilgiris";
import { landSquares, roadDistance, squares, type Square } from "./geo";

/**
 * A small, honest version of the problem.
 *
 * 1. Place animals on real terrain. They favour tree cover and keep away from
 *    main roads, with random variation the correction is never told about.
 * 2. Send a survey out. Squares near a road are likelier to be visited, and two
 *    observers each miss some of the animals in front of them.
 * 3. Estimate the total from the survey alone.
 */

export type Animal = {
  /** Fraction of the map from the north-west corner. */
  u: number;
  v: number;
  square: number;
  /** Kilometres to the nearest main road. */
  km: number;
};

export type SurveySettings = {
  /** 0 keeps teams on the tarmac, 1 sends them almost anywhere. */
  reach: number;
  /** Chance that one observer notices an animal that is there. */
  sight: number;
  seed: number;
};

export type Estimate = { value: number; low: number; high: number };

export type Survey = {
  /** Indices into `squares`. */
  visited: number[];
  /** Indices into `animals`. */
  logged: number[];
  /** Middle distance from a road among visited squares, in kilometres. */
  medianKm: number;
  /** Count per visited square multiplied up to the whole map. */
  scaled: number;
  corrected: Estimate;
  /** Share of the animals in visited squares that at least one observer saw. */
  detection: number;
  /** Land squares farther from a road than anywhere the survey went. */
  beyond: number;
  /** True when too much of the map lies past the survey's own reach. */
  weak: boolean;
};

export const VISITS = 180;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function poisson(mean: number, rnd: () => number) {
  const limit = Math.exp(-mean);
  let k = 0;
  let p = rnd();
  while (p > limit) {
    k++;
    p *= rnd();
  }
  return k;
}

/** Mean 1, moderate spread. Sum of exponentials, so no special functions. */
function patchiness(rnd: () => number) {
  let s = 0;
  for (let i = 0; i < 4; i++) s -= Math.log(1 - rnd());
  return s / 4;
}

/* ------------------------------------------------------------------ */
/* The forest                                                          */
/* ------------------------------------------------------------------ */

function populate(seed: number): Animal[] {
  const rnd = mulberry32(seed);
  const side = 1 / CELLS;
  const out: Animal[] = [];
  for (const s of landSquares) {
    const mean =
      0.43 *
      Math.exp(1.05 * s.tree + 1.25 * (1 - Math.exp(-s.km / 2.4))) *
      (1 - 0.7 * s.farm) *
      patchiness(rnd);
    const n = poisson(mean, rnd);
    for (let i = 0; i < n; i++) {
      const u = (s.col + 0.06 + 0.88 * rnd()) * side;
      const v = (s.row + 0.06 + 0.88 * rnd()) * side;
      out.push({ u, v, square: s.index, km: roadDistance(u * 30000, v * 30000) / 1000 });
    }
  }
  return out;
}

export const animals: Animal[] = populate(1829);
export const TRUE_TOTAL = animals.length;

const residents: number[][] = squares.map(() => []);
animals.forEach((a, i) => residents[a.square].push(i));

/* ------------------------------------------------------------------ */
/* The correction                                                      */
/* ------------------------------------------------------------------ */

/**
 * Covariates the correction is allowed to use. Distance is capped at `cap`, so
 * the model never projects a trend past the farthest place anyone visited.
 */
const features = (s: Square, cap = Infinity): number[] => [
  1,
  (s.tree - 0.6) / 0.3,
  (Math.log(Math.min(s.km, cap) + 0.6) - 0.9) / 0.65,
];

/** Invert a symmetric 3 x 3 matrix given as [a, b, c, d, e, f]. */
function invert3([a, b, c, d, e, f]: number[]) {
  const A = d * f - e * e;
  const B = c * e - b * f;
  const C = b * e - c * d;
  const det = a * A + b * B + c * C || 1e-9;
  return [A, B, C, a * f - c * c, b * c - a * e, a * d - b * b].map((x) => x / det);
}

const mul3 = (m: number[], x: number[]) => [
  m[0] * x[0] + m[1] * x[1] + m[2] * x[2],
  m[1] * x[0] + m[3] * x[1] + m[4] * x[2],
  m[2] * x[0] + m[4] * x[1] + m[5] * x[2],
];

/** Weak pull towards "no effect", so thin data widens the range instead of exploding. */
const RIDGE = [1e-4, 0.6, 0.6];

/**
 * Poisson regression of counts on tree cover and distance from a road, then a
 * prediction for every land square on the map.
 */
function correct(
  rows: number[][],
  counts: number[],
  detection: number,
  detectionSe: number,
  cap: number,
): Estimate {
  const total = counts.reduce((a, b) => a + b, 0);
  let beta = [Math.log((total + 0.5) / rows.length / detection), 0, 0];
  let cov = [1, 0, 0, 1, 0, 1];

  for (let iter = 0; iter < 25; iter++) {
    const h = [RIDGE[0], 0, 0, RIDGE[1], 0, RIDGE[2]];
    const g = [0, -RIDGE[1] * beta[1], -RIDGE[2] * beta[2]];
    for (let i = 0; i < rows.length; i++) {
      const x = rows[i];
      const mu = detection * Math.exp(Math.min(8, beta[0] + beta[1] * x[1] + beta[2] * x[2]));
      const r = counts[i] - mu;
      g[0] += r;
      g[1] += r * x[1];
      g[2] += r * x[2];
      h[0] += mu;
      h[1] += mu * x[1];
      h[2] += mu * x[2];
      h[3] += mu * x[1] * x[1];
      h[4] += mu * x[1] * x[2];
      h[5] += mu * x[2] * x[2];
    }
    cov = invert3(h);
    const step = mul3(cov, g);
    beta = beta.map((b, k) => b + Math.max(-1, Math.min(1, step[k])));
    if (Math.abs(step[0]) + Math.abs(step[1]) + Math.abs(step[2]) < 1e-6) break;
  }

  // Counts are patchier than a pure Poisson process. Measure by how much.
  let chi = 0;
  for (let i = 0; i < rows.length; i++) {
    const x = rows[i];
    const mu = detection * Math.exp(beta[0] + beta[1] * x[1] + beta[2] * x[2]);
    chi += (counts[i] - mu) ** 2 / Math.max(mu, 1e-6);
  }
  const spread = Math.max(1, chi / Math.max(1, rows.length - 3));

  let value = 0;
  const grad = [0, 0, 0];
  for (const s of landSquares) {
    const x = features(s, cap);
    const m = Math.exp(beta[0] + beta[1] * x[1] + beta[2] * x[2]);
    value += m;
    grad[0] += m;
    grad[1] += m * x[1];
    grad[2] += m * x[2];
  }
  const cg = mul3(cov, grad);
  const modelVar = spread * (grad[0] * cg[0] + grad[1] * cg[1] + grad[2] * cg[2]);
  const processVar = spread * value;
  const detectVar = (value * detectionSe) ** 2 / detection ** 2;
  const rel = Math.sqrt(modelVar + processVar + detectVar) / value;
  const k = Math.exp(1.645 * Math.min(rel, 1.2));
  return { value, low: value / k, high: value * k };
}

/* ------------------------------------------------------------------ */
/* The survey                                                          */
/* ------------------------------------------------------------------ */

/** Kilometres over which the chance of a visit falls away. */
const reachKm = (reach: number) => 0.32 * Math.pow(26, reach);

export function runSurvey({ reach, sight, seed }: SurveySettings): Survey {
  const rnd = mulberry32(seed * 7919 + 17);
  const scale = reachKm(reach);

  // Weighted draw without replacement: smallest exponential clock wins.
  const visited = landSquares
    .map((s) => ({ s, clock: -Math.log(1 - rnd()) * Math.exp(Math.min(60, s.km / scale)) }))
    .sort((a, b) => a.clock - b.clock)
    .slice(0, VISITS)
    .map((e) => e.s);

  let both = 0;
  let onlyA = 0;
  let onlyB = 0;
  const logged: number[] = [];
  const counts: number[] = [];
  for (const s of visited) {
    let n = 0;
    for (const id of residents[s.index]) {
      const a = rnd() < sight;
      const b = rnd() < sight;
      if (!a && !b) continue;
      if (a && b) both++;
      else if (a) onlyA++;
      else onlyB++;
      n++;
      logged.push(id);
    }
    counts.push(n);
  }

  // Two observers log separately. Their overlap shows how much both missed.
  const pa = (both + 0.5) / (both + onlyB + 1);
  const pb = (both + 0.5) / (both + onlyA + 1);
  const detection = 1 - (1 - pa) * (1 - pb);
  const seen = Math.max(1, logged.length);
  const detectionSe = Math.sqrt(((1 - pa) * (1 - pb) * detection) / seen) * 1.6;

  const kms = visited.map((s) => s.km).sort((a, b) => a - b);
  const farthest = kms[kms.length - 1];
  const rows = visited.map((s) => features(s));
  const corrected = correct(rows, counts, detection, detectionSe, farthest);
  const beyond = landSquares.filter((s) => s.km > farthest).length;

  return {
    visited: visited.map((s) => s.index),
    logged,
    medianKm: kms[Math.floor(kms.length / 2)],
    scaled: (logged.length / visited.length) * landSquares.length,
    corrected,
    detection,
    beyond,
    weak: beyond > landSquares.length * 0.3 || corrected.high / corrected.low > 2.6,
  };
}

/* ------------------------------------------------------------------ */
/* Repeats and next walks                                              */
/* ------------------------------------------------------------------ */

export type Repeat = { scaled: number; corrected: number; held: boolean };

/** One extra survey with the same settings, reduced to what the chart needs. */
export function repeatSurvey(settings: SurveySettings, i: number): Repeat {
  const s = runSurvey({ ...settings, seed: settings.seed * 1000 + 101 + i });
  return {
    scaled: s.scaled,
    corrected: s.corrected.value,
    held: s.corrected.low <= TRUE_TOTAL && TRUE_TOTAL <= s.corrected.high,
  };
}

export type NextWalk = Square & { rank: number };

/**
 * Squares that would teach the correction most: unlike the ones already
 * visited, and spaced out so one trip does not cover two of them.
 */
export function nextWalks(survey: Survey, count = 5): NextWalk[] {
  const rows = survey.visited.map((i) => features(squares[i]));
  const h = [0.2, 0, 0, 0.2, 0, 0.2];
  for (const x of rows) {
    h[0] += 1;
    h[1] += x[1];
    h[2] += x[2];
    h[3] += x[1] * x[1];
    h[4] += x[1] * x[2];
    h[5] += x[2] * x[2];
  }
  const cov = invert3(h);
  const been = new Set(survey.visited);
  const ranked = landSquares
    .filter((s) => !been.has(s.index) && Math.min(s.col, s.row, CELLS - 1 - s.col, CELLS - 1 - s.row) >= 3)
    .map((s) => {
      const x = features(s);
      const c = mul3(cov, x);
      return { s, gain: (x[0] * c[0] + x[1] * c[1] + x[2] * c[2]) * (0.4 + s.tree) };
    })
    .sort((a, b) => b.gain - a.gain);
  const out: NextWalk[] = [];
  for (const { s } of ranked) {
    if (out.every((o) => Math.hypot(o.col - s.col, o.row - s.row) >= 6)) {
      out.push({ ...s, rank: out.length + 1 });
      if (out.length === count) break;
    }
  }
  return out;
}
