import { EXTENT_M, HEIGHT_SIZE, MAIN_ROADS, MINOR_ROADS } from "../data/nilgiris";
import { heightAt, heights, roadDistance } from "./geo";
import type { Animal } from "./sim";

/** World units are kilometres. x runs east, z runs south, y is up. */
const KM = EXTENT_M / 1000;
/** Vertical exaggeration, stated on the page next to the map legend. */
export const RELIEF = 2;
const BASE_KM = 0.85;

export type View = {
  /** Compass bearing from the target to the camera. 0 is due north of it. */
  bearing: number;
  /** Degrees above the horizon. */
  pitch: number;
  /** Kilometres from the target. */
  range: number;
  /** Target, in kilometres from the centre of the map. */
  x: number;
  z: number;
  /** Shifts the picture down the canvas, as a fraction of its height. */
  drop: number;
  /** Shifts the picture right, as a fraction of the canvas width. */
  slide: number;
};

export type Keyframe = View & { at: number; reveal: number };

type SceneOptions = {
  texture: TexImageSource;
  field: RoadField;
  animals: Animal[];
  logged: number[];
  mist: [number, number, number];
  keyframes: (aspect: number) => Keyframe[];
  /** Where the skyline should sit in the first shot, as a fraction of the canvas height. */
  skyline: () => number;
  still: boolean;
  onFrame?: (project: Project) => void;
};

export type Project = (u: number, v: number, liftKm?: number) => { x: number; y: number; depth: number };

export type TerrainScene = {
  setProgress: (p: number) => void;
  setRunning: (on: boolean) => void;
  resize: () => void;
  destroy: () => void;
};

/* ------------------------------------------------------------------ */
/* Shaders                                                             */
/* ------------------------------------------------------------------ */

const LAND_VS = `#version 300 es
precision highp float;
in float aHeight;
uniform mat4 uVP;
uniform vec3 uEye;
out vec2 vUV;
out float vAlt;
out float vDist;
void main() {
  int n = ${HEIGHT_SIZE};
  vec2 g = vec2(gl_VertexID % n, gl_VertexID / n);
  vUV = (g + 0.5) / float(n);
  vAlt = aHeight;
  vec3 p = vec3((vUV.x - 0.5) * ${KM.toFixed(1)}, (aHeight - ${BASE_KM}) * ${RELIEF.toFixed(2)}, (vUV.y - 0.5) * ${KM.toFixed(1)});
  vDist = distance(p, uEye);
  gl_Position = uVP * vec4(p, 1.0);
}`;

const LAND_FS = `#version 300 es
precision highp float;
in vec2 vUV;
in float vAlt;
in float vDist;
uniform sampler2D uBase;
uniform sampler2D uField;
uniform vec3 uMist;
uniform float uReveal;
uniform float uTime;
uniform vec2 uHaze;
out vec4 frag;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  return 0.55 * noise(p) + 0.29 * noise(p * 2.03 + 7.1) + 0.16 * noise(p * 4.1 + 3.7);
}

void main() {
  vec3 land = texture(uBase, vUV).rgb;
  vec3 field = texture(uField, vUV).rgb;

  // Roads, drawn from a distance field so they stay crisp up close.
  float mpp = max(length(dFdx(vUV)), length(dFdy(vUV))) * ${EXTENT_M.toFixed(1)};
  float main_ = field.r * 204.0;
  float minor = field.b * 204.0;
  float w = max(30.0, 0.8 * mpp);
  float fade = clamp(60.0 / mpp, 0.35, 1.0);
  land = mix(land, vec3(0.05, 0.16, 0.15), 0.45 * fade * (1.0 - smoothstep(w * 1.9 - mpp, w * 1.9 + mpp, main_)));
  land = mix(land, vec3(0.98, 0.97, 0.92), 0.30 * fade * (1.0 - smoothstep(16.0 - mpp, 16.0 + mpp, minor)));
  land = mix(land, vec3(0.99, 0.98, 0.94), 0.95 * fade * (1.0 - smoothstep(w - mpp * 0.7, w + mpp * 0.7, main_)));

  // Mist sits over everything the survey never reached, and pulls back from
  // the road outwards as uReveal grows.
  float km = field.g * 12.75;
  float n = fbm(vUV * 9.0 + vec2(uTime * 0.012, uTime * 0.007));
  float wisps = fbm(vUV * 26.0 - vec2(uTime * 0.02, 0.0));
  float edge = km + (n - 0.5) * 2.6 + (wisps - 0.5) * 0.9;
  float front = mix(0.0, 17.0, uReveal);
  float mist = smoothstep(0.35 + front, 2.3 + front, edge);
  // It pools in the low ground and thins on the ridges.
  mist *= mix(1.0, 0.72, smoothstep(1.5, 2.4, vAlt));
  mist = max(mist * 0.965, (1.0 - uReveal) * 0.34 * smoothstep(1.35, 0.7, vAlt) * n * 1.6);

  float haze = 1.0 - exp(-max(0.0, vDist - uHaze.x) * uHaze.y);
  vec2 rim2 = min(vUV, 1.0 - vUV);
  float rim = 1.0 - smoothstep(0.0, 0.085, min(rim2.x, rim2.y) + (wisps - 0.5) * 0.045);

  vec3 cloud = uMist + (n - 0.5) * vec3(0.075, 0.06, 0.055);
  vec3 c = mix(land, cloud, clamp(mist, 0.0, 1.0));
  c = mix(c, uMist, clamp(max(haze, rim), 0.0, 1.0));
  frag = vec4(c, 1.0);
}`;

const MARK_VS = `#version 300 es
precision highp float;
in vec3 aPos;
in float aBirth;
in float aKind;
uniform mat4 uVP;
uniform float uIntro;
uniform float uReveal;
uniform float uSize;
uniform float uRef;
uniform vec2 uHaze;
uniform vec3 uEye;
out float vKind;
out float vShow;
out float vPx;
void main() {
  gl_Position = uVP * vec4(aPos, 1.0);
  float grow = aKind < 0.5
    ? smoothstep(aBirth, aBirth + 0.06, uIntro)
    : smoothstep(aBirth, aBirth + 0.05, uReveal);
  float dist = distance(aPos, uEye);
  float haze = exp(-max(0.0, dist - uHaze.x) * uHaze.y);
  float near = clamp(uRef / dist, 0.42, 1.7);
  float overshoot = 1.0 + 0.5 * sin(grow * 3.14159);
  vPx = uSize * near * overshoot * (aKind < 0.5 ? 1.0 : 0.94);
  gl_PointSize = max(1.0, vPx + 2.0);
  vKind = aKind;
  vec2 uv = aPos.xz / ${KM.toFixed(1)} + 0.5;
  vec2 rim = min(uv, 1.0 - uv);
  vShow = grow * smoothstep(0.08, 0.5, haze) * smoothstep(0.03, 0.075, min(rim.x, rim.y));
  if (vShow < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

const MARK_FS = `#version 300 es
precision highp float;
in float vKind;
in float vShow;
in float vPx;
uniform vec3 uTape;
out vec4 frag;
void main() {
  float r = length(gl_PointCoord - 0.5) * (vPx + 2.0);
  float R = vPx * 0.5;
  float disc = 1.0 - smoothstep(R - 0.7, R + 0.7, r);
  if (disc < 0.01) discard;
  if (vKind < 0.5) {
    float core = 1.0 - smoothstep(R * 0.80 - 0.7, R * 0.80 + 0.7, r);
    frag = vec4(mix(vec3(1.0), uTape, core), disc * vShow);
  } else {
    float hole = 1.0 - smoothstep(R * 0.50 - 0.8, R * 0.50 + 0.8, r);
    frag = vec4(vec3(1.0), disc * vShow * mix(0.96, 0.10, hole));
  }
}`;

const STEM_VS = `#version 300 es
precision highp float;
in vec3 aPos;
in float aBirth;
uniform mat4 uVP;
uniform float uIntro;
out float vShow;
void main() {
  gl_Position = uVP * vec4(aPos, 1.0);
  vec2 uv = aPos.xz / ${KM.toFixed(1)} + 0.5;
  vec2 rim = min(uv, 1.0 - uv);
  vShow = smoothstep(aBirth, aBirth + 0.06, uIntro) * smoothstep(0.03, 0.075, min(rim.x, rim.y));
  if (vShow < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

const STEM_FS = `#version 300 es
precision mediump float;
in float vShow;
uniform vec3 uTape;
out vec4 frag;
void main() { frag = vec4(uTape, 0.85 * vShow); }`;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
  const uniforms: Record<string, WebGLUniformLocation> = {};
  const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(p, i)!;
    uniforms[info.name] = gl.getUniformLocation(p, info.name)!;
  }
  return { p, u: uniforms, a: (name: string) => gl.getAttribLocation(p, name) };
}

type Program = ReturnType<typeof program>;

export type RoadField = { size: number; data: Uint8Array };

/**
 * R: metres to a main road. G: kilometres to a main road. B: metres to a minor road.
 * Yields between passes so a slow phone can still respond while it is built.
 */
export async function buildRoadField(size: number): Promise<RoadField> {
  const data = new Uint8Array(size * size * 4);
  const mpp = EXTENT_M / size;
  const reach = 204;
  const pause = () => new Promise((r) => setTimeout(r));

  const near = (lines: number[][], channel: number) => {
    const best = new Float32Array(size * size).fill(reach * reach);
    for (const line of lines) {
      for (let s = 0; s + 3 < line.length; s += 2) {
        const ax = line[s] * 10;
        const ay = line[s + 1] * 10;
        const bx = line[s + 2] * 10;
        const by = line[s + 3] * 10;
        const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach) / mpp));
        const x1 = Math.min(size - 1, Math.ceil((Math.max(ax, bx) + reach) / mpp));
        const y0 = Math.max(0, Math.floor((Math.min(ay, by) - reach) / mpp));
        const y1 = Math.min(size - 1, Math.ceil((Math.max(ay, by) + reach) / mpp));
        const dx = bx - ax;
        const dy = by - ay;
        const len = dx * dx + dy * dy || 1;
        for (let j = y0; j <= y1; j++) {
          const py = (j + 0.5) * mpp;
          for (let i = x0; i <= x1; i++) {
            const px = (i + 0.5) * mpp;
            let t = ((px - ax) * dx + (py - ay) * dy) / len;
            t = t < 0 ? 0 : t > 1 ? 1 : t;
            const ex = ax + t * dx - px;
            const ey = ay + t * dy - py;
            const d = ex * ex + ey * ey;
            const k = j * size + i;
            if (d < best[k]) best[k] = d;
          }
        }
      }
    }
    for (let k = 0; k < best.length; k++) data[k * 4 + channel] = (Math.sqrt(best[k]) / reach) * 255 + 0.5;
  };
  near(MAIN_ROADS, 0);
  await pause();
  near(MINOR_ROADS, 2);
  await pause();

  const coarse = 60;
  const far = new Float32Array((coarse + 1) * (coarse + 1));
  for (let j = 0; j <= coarse; j++) {
    for (let i = 0; i <= coarse; i++)
      far[j * (coarse + 1) + i] = roadDistance((i / coarse) * EXTENT_M, (j / coarse) * EXTENT_M) / 1000;
    if (j % 15 === 14) await pause();
  }
  for (let j = 0; j < size; j++) {
    const y = ((j + 0.5) / size) * coarse;
    const y0 = Math.floor(y);
    const fy = y - y0;
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) / size) * coarse;
      const x0 = Math.floor(x);
      const fx = x - x0;
      const k = y0 * (coarse + 1) + x0;
      const d =
        (far[k] * (1 - fx) + far[k + 1] * fx) * (1 - fy) +
        (far[k + coarse + 1] * (1 - fx) + far[k + coarse + 2] * fx) * fy;
      data[(j * size + i) * 4 + 1] = Math.min(255, Math.round((d / 12.75) * 255));
      data[(j * size + i) * 4 + 3] = 255;
    }
  }
  return { size, data };
}

type Mat4 = Float32Array;

function multiply(a: Mat4, b: Mat4): Mat4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}

const FOV = 32;

function camera(view: View, aspect: number) {
  const b = (view.bearing * Math.PI) / 180;
  const p = (view.pitch * Math.PI) / 180;
  const u = Math.min(1, Math.max(0, view.x / KM + 0.5));
  const v = Math.min(1, Math.max(0, view.z / KM + 0.5));
  const ty = (heightAt(u, v) / 1000 - BASE_KM) * RELIEF;
  // North is -z.
  const dir = [Math.sin(b) * Math.cos(p), Math.sin(p), -Math.cos(b) * Math.cos(p)];
  const eye = [view.x + dir[0] * view.range, ty + dir[1] * view.range, view.z + dir[2] * view.range];
  // Camera basis. Right is horizontal, so the picture never rolls.
  const f = dir;
  const rx = [Math.cos(b), 0, Math.sin(b)].map((n) => -n);
  const up = [f[1] * rx[2] - f[2] * rx[1], f[2] * rx[0] - f[0] * rx[2], f[0] * rx[1] - f[1] * rx[0]];
  const dot = (a: number[], c: number[]) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2];
  const viewM = Float32Array.from([
    rx[0], up[0], f[0], 0,
    rx[1], up[1], f[1], 0,
    rx[2], up[2], f[2], 0,
    -dot(rx, eye), -dot(up, eye), -dot(f, eye), 1,
  ]);
  const near = 0.4;
  const far = 160;
  const t = 1 / Math.tan((FOV * Math.PI) / 360);
  const proj = Float32Array.from([
    t / aspect, 0, 0, 0,
    0, t, 0, 0,
    -2 * view.slide, 2 * view.drop, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0,
  ]);
  return { vp: multiply(proj, viewM), eye };
}

/** Highest point of the land on screen, as a fraction of the canvas height. */
function skylineOf(view: View, aspect: number) {
  const { vp } = camera({ ...view, drop: 0 }, aspect);
  let top = 1;
  for (let j = 2; j < 38; j++)
    for (let i = 2; i < 38; i++) {
      const u = i / 40;
      const v = j / 40;
      const x = (u - 0.5) * KM;
      const y = (heightAt(u, v) / 1000 - BASE_KM) * RELIEF;
      const z = (v - 0.5) * KM;
      const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      const sx = (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w;
      if (w <= 0 || Math.abs(sx) > 1) continue;
      top = Math.min(top, (1 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w) / 2);
    }
  return top;
}

const ease = (t: number) => t * t * (3 - 2 * t);

function interpolate(frames: Keyframe[], p: number): Keyframe {
  if (p <= frames[0].at) return frames[0];
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1];
    const b = frames[i];
    if (p <= b.at) {
      const t = ease((p - a.at) / (b.at - a.at));
      const mix = (x: number, y: number) => x + (y - x) * t;
      return {
        at: p,
        bearing: mix(a.bearing, b.bearing),
        pitch: mix(a.pitch, b.pitch),
        range: mix(a.range, b.range),
        x: mix(a.x, b.x),
        z: mix(a.z, b.z),
        drop: mix(a.drop, b.drop),
        slide: mix(a.slide, b.slide),
        reveal: mix(a.reveal, b.reveal),
      };
    }
  }
  return frames[frames.length - 1];
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

export function createTerrainScene(canvas: HTMLCanvasElement, options: SceneOptions): TerrainScene | null {
  // Kept transparent underneath, so a cleared canvas shows the page colour and never black.
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  if (!gl) return null;

  let land: Program, mark: Program, stem: Program;
  try {
    land = program(gl, LAND_VS, LAND_FS);
    mark = program(gl, MARK_VS, MARK_FS);
    stem = program(gl, STEM_VS, STEM_FS);
  } catch (e) {
    console.warn("Terrain scene unavailable:", e);
    return null;
  }

  const attribute = (loc: number, data: Float32Array, size: number) => {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };

  /* Ground mesh */
  const n = HEIGHT_SIZE;
  const landVao = gl.createVertexArray();
  gl.bindVertexArray(landVao);
  attribute(land.a("aHeight"), heights.map((h) => h / 1000), 1);
  const index = new Uint32Array((n - 1) * (n - 1) * 6);
  for (let j = 0, k = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      index.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], k);
      k += 6;
    }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);

  /* Markers */
  const place = (a: Animal, lift: number): [number, number, number] => [
    (a.u - 0.5) * KM,
    (heightAt(a.u, a.v) / 1000 - BASE_KM) * RELIEF + lift,
    (a.v - 0.5) * KM,
  ];
  const isLogged = new Set(options.logged);
  // Sightings appear in the order a team would drive the loop.
  const angle = (a: Animal) => (Math.atan2(a.v - 0.5, a.u - 0.42) + Math.PI) / (2 * Math.PI);
  const pos: number[] = [];
  const birth: number[] = [];
  const kind: number[] = [];
  const stemPos: number[] = [];
  const stemBirth: number[] = [];
  options.animals.forEach((a, i) => {
    if (isLogged.has(i)) return;
    pos.push(...place(a, 0.1));
    birth.push(Math.min(0.94, 0.02 + a.km / 13.5));
    kind.push(1);
  });
  options.logged.forEach((i) => {
    const a = options.animals[i];
    const b = 0.06 + 0.86 * angle(a);
    pos.push(...place(a, 0.42));
    birth.push(b);
    kind.push(0);
    stemPos.push(...place(a, 0), ...place(a, 0.42));
    stemBirth.push(b, b);
  });
  const markVao = gl.createVertexArray();
  gl.bindVertexArray(markVao);
  attribute(mark.a("aPos"), Float32Array.from(pos), 3);
  attribute(mark.a("aBirth"), Float32Array.from(birth), 1);
  attribute(mark.a("aKind"), Float32Array.from(kind), 1);
  const stemVao = gl.createVertexArray();
  gl.bindVertexArray(stemVao);
  attribute(stem.a("aPos"), Float32Array.from(stemPos), 3);
  attribute(stem.a("aBirth"), Float32Array.from(stemBirth), 1);
  gl.bindVertexArray(null);

  /* Textures */
  const texture = (unit: number, upload: () => void, mip: boolean) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    upload();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mip) {
      gl.generateMipmap(gl.TEXTURE_2D);
      const ext = gl.getExtension("EXT_texture_filter_anisotropic");
      if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
  };
  texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, options.texture), true);
  const { size, data } = options.field;
  texture(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data), false);

  gl.enable(gl.DEPTH_TEST);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(...options.mist, 1);

  /* State */
  const tape: [number, number, number] = [1, 0.25, 0.51];
  let frames = options.keyframes(1.6);
  let target = 0;
  let shown = -1;
  let running = false;
  let raf = 0;
  let last = 0;
  let started = 0;
  let quality = 1;
  let slow = 0;
  let skip = false;
  let cssW = 1;
  let cssH = 1;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    cssW = Math.max(1, rect.width);
    cssH = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, cssW < 700 ? 2 : 1.75) * quality;
    const w = Math.round(cssW * dpr);
    const h = Math.round(cssH * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const aspect = cssW / cssH;
    frames = options.keyframes(aspect);
    // Slide the opening shot so the ridge clears whatever is written above it.
    const drop = Math.min(0.62, Math.max(0.12, options.skyline() - skylineOf(frames[0], aspect)));
    frames[0] = { ...frames[0], drop };
    // Resizing clears the canvas, so redraw before the browser gets to paint it.
    draw(performance.now());
  }

  function draw(now: number) {
    if (!gl) return;
    if (!started) started = now;
    const t = (now - started) / 1000;
    const p = shown < 0 ? target : shown;
    // With reduced motion the camera cuts between two fixed views and only the mist changes.
    const key = !options.still
      ? interpolate(frames, p)
      : p < 0.2
        ? frames[0]
        : { ...frames[2], reveal: interpolate(frames, p).reveal };
    const sway = options.still ? 0 : Math.sin(t * 0.11) * 1.6 * (1 - Math.min(1, p * 1.6));
    const aspect = cssW / cssH;
    const { vp, eye } = camera({ ...key, bearing: key.bearing + sway }, aspect);
    const haze: [number, number] = [key.range * 0.86, 0.075 * Math.pow(Math.cos((key.pitch * Math.PI) / 180), 1.4)];
    const intro = options.still ? 1.1 : Math.min(1.1, Math.max(0, (t - 0.25) / 2.6));

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.disable(gl.BLEND);
    gl.useProgram(land.p);
    gl.uniformMatrix4fv(land.u.uVP, false, vp);
    gl.uniform3fv(land.u.uEye, eye);
    gl.uniform1i(land.u.uBase, 0);
    gl.uniform1i(land.u.uField, 1);
    gl.uniform3fv(land.u.uMist, options.mist);
    gl.uniform1f(land.u.uReveal, key.reveal);
    gl.uniform1f(land.u.uTime, options.still ? 0 : t);
    gl.uniform2fv(land.u.uHaze, haze);
    gl.bindVertexArray(landVao);
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);

    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.useProgram(stem.p);
    gl.uniformMatrix4fv(stem.u.uVP, false, vp);
    gl.uniform1f(stem.u.uIntro, intro);
    gl.uniform3fv(stem.u.uTape, tape);
    gl.bindVertexArray(stemVao);
    gl.drawArrays(gl.LINES, 0, stemPos.length / 3);

    const scale = canvas.width / cssW;
    gl.useProgram(mark.p);
    gl.uniformMatrix4fv(mark.u.uVP, false, vp);
    gl.uniform1f(mark.u.uIntro, intro);
    gl.uniform1f(mark.u.uReveal, key.reveal);
    gl.uniform1f(mark.u.uSize, (cssW < 700 ? 8.5 : 11) * scale);
    gl.uniform1f(mark.u.uRef, key.range);
    gl.uniform2fv(mark.u.uHaze, haze);
    gl.uniform3fv(mark.u.uEye, eye);
    gl.uniform3fv(mark.u.uTape, tape);
    gl.bindVertexArray(markVao);
    gl.drawArrays(gl.POINTS, 0, pos.length / 3);
    gl.depthMask(true);
    gl.bindVertexArray(null);

    options.onFrame?.((u, v, lift = 0) => {
      const x = (u - 0.5) * KM;
      const y = (heightAt(u, v) / 1000 - BASE_KM) * RELIEF + lift;
      const z = (v - 0.5) * KM;
      const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
      return {
        x: ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w + 1) * 0.5 * cssW,
        y: (1 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w) * 0.5 * cssH,
        depth: w,
      };
    });
  }

  function tick(now: number) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    if (shown < 0) shown = target;
    const gap = target - shown;
    shown += options.still ? gap : gap * (1 - Math.exp(-dt * 7));
    if (Math.abs(target - shown) < 1e-4) shown = target;

    // Halve the frame rate while only the mist is drifting.
    const moving = Math.abs(gap) > 5e-4 || now - started < 3200;
    skip = !moving && !skip;
    if (skip) return;
    draw(now);

    // Drop resolution on devices that cannot keep up.
    if (dt > 0.045 && quality > 0.5) {
      if (++slow > 14) {
        quality = Math.max(0.5, quality * 0.78);
        slow = 0;
        resize();
      }
    } else if (slow > 0) slow -= 0.5;
  }

  resize();

  return {
    setProgress(p) {
      target = p;
      if (!running) {
        shown = p;
        draw(performance.now());
      }
    },
    setRunning(on) {
      if (on === running) return;
      running = on;
      last = 0;
      if (on) raf = requestAnimationFrame(tick);
      else cancelAnimationFrame(raf);
    },
    resize,
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
