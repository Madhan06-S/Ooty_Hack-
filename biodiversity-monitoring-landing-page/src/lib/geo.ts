import {
  BOUNDS,
  CELLS,
  CELL_FARM_B64,
  CELL_TREE_B64,
  CELL_WATER_B64,
  EXTENT_M,
  HEIGHTS_B64,
  HEIGHT_SEED,
  HEIGHT_SIZE,
  HEIGHT_STEP,
  MAIN_ROADS,
} from "../data/nilgiris";

function bytes(b64: string): Uint8Array {
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Undo the planar prediction used when the elevation grid was packed. */
function unpackHeights(): Float32Array {
  const res = bytes(HEIGHTS_B64);
  const n = HEIGHT_SIZE;
  const q = new Int32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const k = j * n + i;
      const r = (res[k] << 24) >> 24;
      let p: number;
      if (i && j) p = q[k - 1] + q[k - n] - q[k - n - 1];
      else if (i) p = q[k - 1];
      else if (j) p = q[k - n];
      else p = HEIGHT_SEED;
      q[k] = p + r;
    }
  }
  const out = new Float32Array(n * n);
  for (let k = 0; k < out.length; k++) out[k] = q[k] * HEIGHT_STEP;
  return out;
}

/** Elevation in metres, row-major from the north-west corner. */
export const heights = unpackHeights();

/** Bilinear elevation lookup. u and v run 0 to 1 from the north-west corner. */
export function heightAt(u: number, v: number): number {
  const n = HEIGHT_SIZE;
  const x = Math.min(n - 1.001, Math.max(0, u * n - 0.5));
  const y = Math.min(n - 1.001, Math.max(0, v * n - 0.5));
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const k = j * n + i;
  return (
    (heights[k] * (1 - fx) + heights[k + 1] * fx) * (1 - fy) +
    (heights[k + n] * (1 - fx) + heights[k + n + 1] * fx) * fy
  );
}

/** Main road segments as [ax, ay, bx, by] in metres. */
const segments: Float32Array = (() => {
  const s: number[] = [];
  for (const line of MAIN_ROADS) {
    for (let i = 0; i + 3 < line.length; i += 2) {
      s.push(line[i] * 10, line[i + 1] * 10, line[i + 2] * 10, line[i + 3] * 10);
    }
  }
  return Float32Array.from(s);
})();

/** Metres from a point to the nearest main road. */
export function roadDistance(x: number, y: number): number {
  let best = Infinity;
  for (let i = 0; i < segments.length; i += 4) {
    const ax = segments[i];
    const ay = segments[i + 1];
    const dx = segments[i + 2] - ax;
    const dy = segments[i + 3] - ay;
    const len = dx * dx + dy * dy;
    let t = len ? ((x - ax) * dx + (y - ay) * dy) / len : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = ax + t * dx - x;
    const ey = ay + t * dy - y;
    const d = ex * ex + ey * ey;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

export type Square = {
  index: number;
  /** Column and row from the north-west corner. */
  col: number;
  row: number;
  tree: number;
  farm: number;
  water: number;
  /** Kilometres from the centre of the square to the nearest main road. */
  km: number;
  /** False where the square is mostly reservoir. */
  land: boolean;
};

export const squares: Square[] = (() => {
  const tree = bytes(CELL_TREE_B64);
  const farm = bytes(CELL_FARM_B64);
  const water = bytes(CELL_WATER_B64);
  const side = EXTENT_M / CELLS;
  return Array.from({ length: CELLS * CELLS }, (_, index) => {
    const col = index % CELLS;
    const row = Math.floor(index / CELLS);
    return {
      index,
      col,
      row,
      tree: tree[index] / 255,
      farm: farm[index] / 255,
      water: water[index] / 255,
      km: roadDistance((col + 0.5) * side, (row + 0.5) * side) / 1000,
      land: water[index] < 128,
    };
  });
})();

export const landSquares = squares.filter((s) => s.land);

/** Degrees for a point given as a fraction of the map. */
export function toDegrees(u: number, v: number) {
  return {
    lat: BOUNDS.north - v * (BOUNDS.north - BOUNDS.south),
    lon: BOUNDS.west + u * (BOUNDS.east - BOUNDS.west),
  };
}
