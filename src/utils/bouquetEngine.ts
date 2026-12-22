/**
 * Ultra-fast 60fps 3D ASCII & Particle-Dust Bouquet + Morpho Butterfly Engine
 * Zero per-frame heap allocations, flat typed arrays, direct pixel-buffer dust & glyphs.
 */

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const DOME_CENTER_X = 0;
const DOME_CENTER_Y = -0.45;
const DOME_CENTER_Z = 0;

export const INTRO_SECONDS = 4.0;
export const LOOP_SECONDS = 11.0;
export const FULL_ANIMATION_SECONDS = INTRO_SECONDS + LOOP_SECONDS; // 15.0s full cycle

const INTRO_FLIGHT = 0.22;
const INTRO_TURNS = 1.3;
const INTRO_GLOW = 0.14;
const START_ANGLE = 30.0;
const BLOOM_START = 0.52;
const BLOOM_END = 1.0;
const BREATH = 0.05;

const CLOSEUP_LILY = 1;
const CLOSEUP_ZOOM = 1.65;
const CLOSEUP_TIMES = [0.16, 0.42, 0.62, 0.88] as const;
const CLOSEUP_SLOWDOWN = 0.62;

const CAMERA_TILT = 30.0;
const CAMERA_DISTANCE = 17.0;
const CENTER_HEIGHT = 1.05;

const LILY_RINGS: ReadonlyArray<readonly [number, number, number]> = [
  [3, 27.0, 30.0],
  [6, 70.0, 0.0],
];
const LILY_LENGTH = 1.22;
const PETAL_WIDTH = 0.33;
const SEPAL_WIDTH = 0.22;
const ROSE_SIZE = 0.43;
const ROSE_CREAM_RATIO = 0.4;
const LEAF_COUNT = 24;
const BUTTERFLY_SPAN = 1.35;
const BUTTERFLY_FLAPS = 30;

const CELL_FILL = 0.22;
const BRIGHTNESS = 1.28;
const OUTLINE = 0.52;

type RGB = readonly [number, number, number];

const LILY_WHITE: RGB = [255, 242, 248];
const LILY_PINK: RGB = [250, 98, 168];
const LILY_DEEP: RGB = [214, 14, 100];
const LILY_SPOT: RGB = [122, 0, 44];
const LILY_THROAT: RGB = [190, 216, 84];
const PETAL_SHADOW_R = 236 / 255 - 1;
const PETAL_SHADOW_G = 128 / 255 - 1;
const PETAL_SHADOW_B = 184 / 255 - 1;

const FILAMENT_COLOR: RGB = [224, 226, 172];
const ANTHER_COLOR: RGB = [164, 60, 16];
const STIGMA_COLOR: RGB = [150, 70, 110];
const ROSE_PINK: RGB = [244, 150, 150];
const ROSE_PINK_DARK: RGB = [128, 34, 52];
const ROSE_CREAM: RGB = [250, 230, 188];
const ROSE_CREAM_DARK: RGB = [146, 98, 56];
const LEAF_LIGHT: RGB = [104, 158, 74];
const LEAF_DARK: RGB = [16, 46, 26];
const PAPER_LIGHT: RGB = [246, 164, 184];
const PAPER_DARK: RGB = [150, 62, 92];
const RIBBON_LIGHT: RGB = [255, 236, 226];
const RIBBON_DARK: RGB = [176, 120, 124];
const MORPHO_LIGHT: RGB = [120, 222, 255];
const MORPHO_BLUE: RGB = [26, 120, 246];
const MORPHO_EDGE: RGB = [22, 34, 84];
const DUST_R = 150;
const DUST_G = 226;
const DUST_B = 255;

const EMPTY_M = 0;
const LILY_M = 1;
const STAMEN_M = 2;
const ROSE_M = 3;
const LEAF_M = 4;
const PAPER_M = 5;
const RIBBON_M = 6;
const WING_M = 7;
const DEW_M = 8;

const SHINE_BY_MAT = new Float32Array([0, 0.13, 0.25, 0.04, 0.12, 0.1, 0.38, 0.3, 0.2]);
const AMBIENT_BY_MAT = new Float32Array([0, 0.5, 0.54, 0.46, 0.38, 0.6, 0.58, 0.66, 0.62]);

const TOKENS: ReadonlyArray<readonly [string, string, string]> = [
  [' ', ' ', ' '],
  ['~;', 'lily()', 'bloom{}lily()'],
  ['i;', 'ij', '01'],
  ['(;)', 'rose()', 'rose(){}'],
  [';,', 'leaf;', 'leaf()'],
  [':;', 'wrap=', 'paper[]='],
  ['=-', 'bow()', 'ribbon[]'],
  ['\\/', 'fly()', 'morpho{}'],
  ['o', 'o', '@'],
];

function norm3(v: readonly [number, number, number]): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

const KEY_LIGHT = norm3([-0.5, 0.68, 0.54]);
const RIM_LIGHT = norm3([0.8, 0.35, 0.1]);
const KL0 = KEY_LIGHT[0];
const KL1 = KEY_LIGHT[1];
const KL2 = KEY_LIGHT[2];
const RL0 = RIM_LIGHT[0];
const RL1 = RIM_LIGHT[1];
const RL2 = RIM_LIGHT[2];

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(TAU * u2);
}

function cross3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function smoothstep(lo: number, hi: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
}

function mixRgb(a: RGB, b: RGB, t: number): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function interpArray(x: number, xs: readonly number[], ys: readonly number[]): number {
  if (x <= xs[0]) return ys[0];
  const last = xs.length - 1;
  if (x >= xs[last]) return ys[last];
  for (let i = 0; i < last; i += 1) {
    if (x >= xs[i] && x <= xs[i + 1]) {
      const t = (x - xs[i]) / (xs[i + 1] - xs[i]);
      return ys[i] + (ys[i + 1] - ys[i]) * t;
    }
  }
  return ys[last];
}

function direction(polar: number, azimuth: number): [number, number, number] {
  return [
    Math.sin(polar) * Math.sin(azimuth),
    Math.cos(polar),
    Math.sin(polar) * Math.cos(azimuth),
  ];
}

type Frame3 = readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
];

function flowerFrame(axis: readonly [number, number, number], spin: number): Frame3 {
  const ref: readonly [number, number, number] =
    Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
  const side = norm3(cross3(ref, axis));
  const other = cross3(side, axis);
  const c = Math.cos(spin);
  const s = Math.sin(spin);
  return [
    [
      c * side[0] + s * other[0],
      c * side[1] + s * other[1],
      c * side[2] + s * other[2],
    ],
    axis,
    [
      c * other[0] - s * side[0],
      c * other[1] - s * side[1],
      c * other[2] - s * side[2],
    ],
  ];
}

function bezierPoint(
  p0: readonly [number, number, number],
  p1: readonly [number, number, number],
  p2: readonly [number, number, number],
  p3: readonly [number, number, number],
  t: number,
): [number, number, number] {
  const u = 1 - t;
  const b0 = u * u * u;
  const b1 = 3 * t * u * u;
  const b2 = 3 * t * t * u;
  const b3 = t * t * t;
  return [
    b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0],
    b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1],
    b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2],
  ];
}

function arrangeBouquet(rng: () => number) {
  const lilies: [number, number, number][] = [];
  for (const [count, polar, turn] of LILY_RINGS) {
    for (let k = 0; k < count; k += 1) {
      const p = ((polar + (rng() * 6 - 3)) * Math.PI) / 180;
      const a = (TAU * k) / count + ((turn + (rng() * 8 - 4)) * Math.PI) / 180;
      lilies.push(direction(p, a));
    }
  }

  const minY = Math.cos((93 * Math.PI) / 180);
  const lilyClear = Math.cos(0.32);
  const roseClear = Math.cos(0.45);
  const roses: [number, number, number][] = [];

  for (let i = 0; i < 2000; i += 1) {
    const spot = norm3([randNormal(rng), randNormal(rng), randNormal(rng)]);
    if (spot[1] <= minY) continue;
    let ok = true;
    for (const l of lilies) {
      if (dot3(spot, l) >= lilyClear) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    for (const r of roses) {
      if (dot3(spot, r) >= roseClear) {
        ok = false;
        break;
      }
    }
    if (ok) roses.push(spot);
  }
  return { lilies, roses };
}

function lilySurface(s: number, v: number, width: number, wavePhase: number) {
  const shape = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(0.07 + 0.93 * s, 0.95)), 0), 0.8);
  const wave = 17 * s + wavePhase + 1.2 * Math.sign(v);
  let lift =
    ((0.17 * v * v - 0.055 * Math.exp(-((v / 0.16) ** 2))) * shape * width) / 0.29;
  lift += 0.05 * Math.sin(wave) * Math.pow(Math.abs(v), 2.5) * shape;
  const tiltV = -(
    0.8 * v +
    0.55 * Math.sign(v) * Math.exp(-(((Math.abs(v) - 0.12) / 0.14) ** 2)) +
    0.1 * Math.sin(v * 30) * (1 - v * v)
  );
  const tiltS = -0.48 * Math.cos(wave) * Math.pow(Math.abs(v), 2.5);
  return { shape, lift, tiltV, tiltS };
}

function lilyPetalColor(s: number, v: number): [number, number, number] {
  const edge =
    0.8 + 0.06 * Math.sin(23 * s + 2 * Math.sign(v)) - 0.22 * smoothstep(0.55, 1.0, s);
  const blush =
    smoothstep(edge + 0.14, edge - 0.4, Math.abs(v)) *
    (0.25 + 0.75 * smoothstep(1.04, 0.62, s));
  let color = mixRgb(LILY_WHITE, LILY_PINK, blush);
  const heart =
    Math.exp(-((v / (0.46 - 0.22 * s)) ** 2)) * smoothstep(1.02, 0.5, s);
  color = mixRgb(color, LILY_DEEP, 0.8 * heart);
  const vein = 0.5 + 0.5 * Math.cos(v * 30 * (1 - 0.15 * s));
  color = mixRgb(color, LILY_DEEP, 0.2 * vein * vein * vein * blush);
  const rib = Math.exp(-((v / 0.055) ** 2)) * smoothstep(0.95, 0.6, s);
  color = mixRgb(color, LILY_WHITE, 0.28 * rib);
  const nectar = smoothstep(0.3, 0.12, s) * Math.exp(-((v / 0.3) ** 2));
  color = mixRgb(color, LILY_WHITE, 0.55 * smoothstep(0.26, 0.1, s));
  color = mixRgb(color, LILY_THROAT, nectar);
  const baseShade = 0.6 + 0.4 * smoothstep(0, 0.2, s);
  return [color[0] * baseShade, color[1] * baseShade, color[2] * baseShade];
}

function writeButterflyPath(seconds: number, out: Float32Array, offset: number) {
  const phase = (TAU * seconds) / LOOP_SECONDS;
  const early = Math.max(0, -seconds / INTRO_SECONDS);
  const orbit = phase - TAU * INTRO_TURNS * Math.pow(early, 1.6);
  const height = 2.15 + 0.28 * Math.sin(2 * phase + 0.6) + 0.1 * Math.sin(5 * phase);
  out[offset] = 2.3 * Math.sin(orbit) - 5.0 * Math.pow(early, 7);
  out[offset + 1] = height - 6.6 * Math.pow(early, 1.4);
  out[offset + 2] = (1.9 + 0.5 * early) * Math.cos(orbit);
}

export interface BouquetMetrics {
  angleDeg: number;
  bloomPct: number;
  letters: number;
}

const LILY_STEPS = 48;

export class BouquetEngine {
  private width = 0;
  private height = 0;
  private cellW = 6;
  private cellH = 9;
  private cols = 0;
  private rows = 0;
  private cx = 0;
  private cy = 0;
  private focal = 1000;
  private imgW = 0;
  private imgH = 0;

  private staticCount = 0;
  private sPos!: Float32Array;
  private sNrm!: Float32Array;
  private sCol!: Float32Array;
  private sMat!: Uint8Array;
  private sArrive!: Float32Array;

  private lilyCount = 9;
  private lilyFrames!: Float32Array;
  private lilyOrigins!: Float32Array;
  private lilySizes!: Float32Array;
  private lilyOffsets!: Float32Array;

  private lilyPtCount = 0;
  private lLily!: Uint8Array;
  private lKind!: Uint8Array;
  private lStep!: Uint16Array;
  private lCosPhi!: Float32Array;
  private lSinPhi!: Float32Array;
  private lAcross!: Float32Array;
  private lLift!: Float32Array;
  private lTiltV!: Float32Array;
  private lTiltS!: Float32Array;
  private lCol!: Float32Array;
  private lMat!: Uint8Array;
  private lArrive!: Float32Array;

  private stamenCount = 0;
  private stPos!: Float32Array;
  private stNrm!: Float32Array;
  private stCol!: Float32Array;

  private wingCount = 0;
  private wX!: Float32Array;
  private wZ!: Float32Array;
  private wCol!: Float32Array;

  private bodyCount = 0;
  private bPos!: Float32Array;
  private bNrm!: Float32Array;
  private bCol!: Float32Array;

  // Flat typed-array dust pool (zero object allocation during render)
  private dustCount = 0;
  private dKind!: Uint8Array; // 0 = static, 1 = lily
  private dIdx!: Int32Array;
  private dLaunchX!: Float32Array;
  private dLaunchY!: Float32Array;
  private dDriftX!: Float32Array;
  private dDriftY!: Float32Array;
  private dArrive!: Float32Array;

  // Reusable per-frame scratch buffers (zero GC)
  private zBuf = new Float32Array(0);
  private rBuf = new Float32Array(0);
  private gBuf = new Float32Array(0);
  private bBuf = new Float32Array(0);
  private cntBuf = new Uint16Array(0);
  private matBuf = new Uint8Array(0);
  private glintBuf = new Float32Array(0);
  private contactBuf = new Float32Array(0);

  private sinT = new Float32Array(0);
  private cosT = new Float32Array(0);
  private rCurve = new Float32Array(0);
  private hCurve = new Float32Array(0);
  private blooms = new Float32Array(0);
  private wFrames = new Float32Array(0);
  private wOrigins = new Float32Array(0);
  private bScratch = new Float32Array(9); // path, prev, next

  // Pre-rendered glyph alpha atlas
  private uniqueChars: string[] = [];
  private blankCharIdx = 0;
  private glyphMasks: Uint8Array[] = [];
  private tokenLookup: Int16Array[] = [];
  private imageData: ImageData | null = null;
  private pixelU32: Uint32Array | null = null;

  constructor() {
    this.buildGeometry();
  }

  private buildGeometry() {
    const rng = createRng(4);
    const { lilies, roses } = arrangeBouquet(createRng(4));
    this.lilyCount = lilies.length;

    const sTmpPos: number[] = [];
    const sTmpNrm: number[] = [];
    const sTmpCol: number[] = [];
    const sTmpMat: number[] = [];
    const sTmpArr: number[] = [];

    const pushStatic = (
      x: number,
      y: number,
      z: number,
      nx: number,
      ny: number,
      nz: number,
      r: number,
      g: number,
      b: number,
      mat: number,
      arrive: number,
    ) => {
      sTmpPos.push(x, y, z);
      sTmpNrm.push(nx, ny, nz);
      sTmpCol.push(r, g, b);
      sTmpMat.push(mat);
      sTmpArr.push(arrive);
    };

    // 1. Wrapping paper (2 fluted cones)
    const stops = [0.0, 0.1, 0.16, 0.5, 0.78, 1.0, 1.2];
    const radii = [0.95, 0.42, 0.36, 1.34, 2.16, 2.76, 3.18];
    const heights = [-5.15, -4.42, -4.1, -2.1, -0.8, 0.02, 0.52];
    const roseTint: RGB = [255, 226, 232];

    for (let layer = 0; layer < 2; layer += 1) {
      const corners = layer === 0 ? 5 : 6;
      const turn = layer === 0 ? 0.2 : 0.75;
      const gap = layer === 0 ? 0.0 : 0.09;
      const na = 72;
      const ns = 48;

      for (let is = 0; is < ns; is += 1) {
        const s = is / (ns - 1);
        for (let ia = 0; ia < na; ia += 1) {
          const a = (TAU * ia) / na;
          const wedge = Math.abs((((a / TAU) * corners + turn) % 1.0) * 2 - 1);
          const q = s * (0.84 + (0.25 - 0.05 * layer) * Math.pow(wedge, 1.2));
          const fold =
            Math.sin(a * corners * 3 + 1.4 * layer) +
            0.5 * Math.sin(a * corners * 5 + 2.0);
          let r = interpArray(q, stops, radii) + gap * smoothstep(0.2, 0.8, q);
          r *=
            1 +
            0.04 * fold * smoothstep(0.02, 0.35, q) * (1 - 0.45 * q) +
            0.05 * fold * smoothstep(0.12, 0.0, q);
          const y =
            interpArray(q, stops, heights) - 0.1 * layer * smoothstep(0.3, 0.9, q);

          const order = (is * 0.7548776662 + ia * 0.569840291) % 1.0;
          if ((order * 7.0) % 1.0 >= (1.15 * r) / 2.9) continue;

          const tone =
            0.62 +
            0.1 * fold +
            0.22 * smoothstep(0.35, 1.0, s) -
            0.45 * Math.exp(-(((q - 0.14) / 0.06) ** 2));
          let col = mixRgb(PAPER_DARK, PAPER_LIGHT, Math.max(0, Math.min(1, tone)));
          col = mixRgb(col, roseTint, 0.75 * smoothstep(0.975, 0.99, s));
          const n = norm3([Math.sin(a), -0.35, Math.cos(a)]);
          const climb = Math.max(0, Math.min(1, (y + 5.2) / 7.0));
          pushStatic(
            r * Math.sin(a),
            y,
            r * Math.cos(a),
            n[0],
            n[1],
            n[2],
            col[0],
            col[1],
            col[2],
            PAPER_M,
            0.7 * climb,
          );
        }
      }
    }

    // 2. Ribbon waist band + loops + tails + knot
    for (let ih = 0; ih < 5; ih += 1) {
      const h = -1 + (2 * ih) / 4;
      const r = 0.44 + 0.03 * Math.cos(h * 2.5);
      const y = -4.22 + 0.17 * h;
      const col = mixRgb(RIBBON_DARK, RIBBON_LIGHT, 0.8 + 0.2 * Math.sin(h * 9));
      for (let ia = 0; ia < 28; ia += 1) {
        const a = (TAU * ia) / 28;
        pushStatic(
          r * Math.sin(a),
          y,
          r * Math.cos(a),
          Math.sin(a),
          0,
          Math.cos(a),
          col[0],
          col[1],
          col[2],
          RIBBON_M,
          0.1,
        );
      }
    }

    const front: readonly [number, number, number] = [0, -4.2, 0.52];
    for (const sign of [-1, 1] as const) {
      const configs: Array<{
        pts: [
          [number, number, number],
          [number, number, number],
          [number, number, number],
          [number, number, number],
        ];
        width: number;
        isLoop: boolean;
        n: number;
      }> = [
        {
          pts: [
            [0, 0, 0],
            [sign * 0.85, 0.8, 0.16],
            [sign * 1.45, -0.25, 0.2],
            [0, 0, 0.1],
          ],
          width: 0.17,
          isLoop: true,
          n: 30,
        },
        {
          pts: [
            [0, 0, 0.05],
            [sign * 0.2, -0.35, 0.22],
            [sign * 0.28, -0.75, 0.2],
            [sign * 0.62, -1.22, 0.3],
          ],
          width: 0.13,
          isLoop: false,
          n: 22,
        },
      ];
      for (const cfg of configs) {
        for (let i = 0; i < cfg.n; i += 1) {
          const t = i / (cfg.n - 1);
          const c = bezierPoint(...cfg.pts, t);
          const next = bezierPoint(...cfg.pts, Math.min(1, t + 0.02));
          const tan = norm3([next[0] - c[0], next[1] - c[1], next[2] - c[2]]);
          const flat = norm3(cross3(tan, [0, 0, 1]));
          const across = norm3([
            0.75 * flat[0],
            0.75 * flat[1],
            0.75 * flat[2] + 0.66,
          ]);
          const nrm = norm3(cross3(tan, across));
          const pinch = cfg.isLoop ? smoothstep(1.0, 0.7, t) : 1.0;
          const w = cfg.width * (0.35 + 0.65 * smoothstep(0, 0.3, t) * pinch);
          for (let iv = 0; iv < 5; iv += 1) {
            const v = -1 + (2 * iv) / 4;
            const tone = Math.min(
              1,
              Math.max(0, 0.55 + 0.45 * Math.abs(v) + 0.2 * Math.sin(5 * t)),
            );
            const col = mixRgb(RIBBON_DARK, RIBBON_LIGHT, tone);
            const y = front[1] + c[1] + across[1] * w * v;
            pushStatic(
              front[0] + c[0] + across[0] * w * v,
              y,
              front[2] + c[2] + across[2] * w * v,
              nrm[0],
              nrm[1],
              nrm[2],
              col[0],
              col[1],
              col[2],
              RIBBON_M,
              0.7 * Math.max(0, Math.min(1, (y + 5.2) / 7.0)),
            );
          }
        }
      }
    }

    for (let i = 0; i < 120; i += 1) {
      const b = norm3([randNormal(rng), randNormal(rng), randNormal(rng)]);
      pushStatic(
        front[0] + b[0] * 0.13,
        front[1] + b[1] * 0.15,
        front[2] + 0.08 + b[2] * 0.11,
        b[0],
        b[1],
        b[2],
        RIBBON_LIGHT[0],
        RIBBON_LIGHT[1],
        RIBBON_LIGHT[2],
        RIBBON_M,
        0.11,
      );
    }

    // 3. Foliage dome & outer leaves
    const domeCount = 1200;
    for (let i = 0; i < domeCount; i += 1) {
      const h = 1 - (2 * (i + 0.5)) / domeCount;
      if (h <= -0.37) continue;
      const turn = GOLDEN * i;
      const ring = Math.sqrt(Math.max(0, 1 - h * h));
      const d0 = ring * Math.sin(turn);
      const d1 = h;
      const d2 = ring * Math.cos(turn);
      const polar = Math.acos(h);
      const tone =
        0.28 + 0.22 * Math.sin(9 * turn + 14 * polar) * Math.sin(17 * polar - 4 * turn);
      const col = mixRgb(LEAF_DARK, LEAF_LIGHT, tone);
      const x = DOME_CENTER_X + d0 * 1.56;
      const y = DOME_CENTER_Y + d1 * 1.56;
      const z = DOME_CENTER_Z + d2 * 1.56;
      pushStatic(
        x,
        y,
        z,
        d0,
        d1,
        d2,
        col[0] * 0.6,
        col[1] * 0.6,
        col[2] * 0.6,
        LEAF_M,
        0.05 + 0.8 * Math.max(0, Math.min(1, (y + 5.2) / 7.0)),
      );
    }

    for (let k = 0; k < LEAF_COUNT; k += 1) {
      const az = (TAU * (k + (rng() * 0.6 - 0.3))) / LEAF_COUNT;
      const axis = direction(((58 + rng() * 28) * Math.PI) / 180, az);
      if (lilies.some((l) => dot3(l, axis) > Math.cos(0.36))) continue;
      let side = norm3(cross3(axis, [0, 1, 0]));
      const back0 = cross3(axis, side);
      const jitter = rng() - 0.5;
      side = norm3([
        side[0] + jitter * back0[0],
        side[1] + jitter * back0[1],
        side[2] + jitter * back0[2],
      ]);
      const back = cross3(side, axis);
      const length = 0.95 + rng() * 0.3;
      const width = 0.13 + rng() * 0.06;
      const ns = 11;
      const nv = 5;
      for (let is = 0; is < ns; is += 1) {
        const s = is / (ns - 1);
        const w = width * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.8)), 0.8);
        for (let iv = 0; iv < nv; iv += 1) {
          const v = -1 + (2 * iv) / (nv - 1);
          const x =
            DOME_CENTER_X +
            axis[0] * (1.45 + length * s) +
            side[0] * (w * v) +
            back[0] * (0.22 * s * s + 0.05 * Math.abs(v));
          const y =
            DOME_CENTER_Y +
            axis[1] * (1.45 + length * s) +
            side[1] * (w * v) +
            back[1] * (0.22 * s * s + 0.05 * Math.abs(v));
          const z =
            DOME_CENTER_Z +
            axis[2] * (1.45 + length * s) +
            side[2] * (w * v) +
            back[2] * (0.22 * s * s + 0.05 * Math.abs(v));
          const tone = Math.max(
            0,
            Math.min(1, 0.35 + 0.45 * s - 0.35 * Math.exp(-((v / 0.22) ** 2))),
          );
          const col = mixRgb(LEAF_DARK, LEAF_LIGHT, tone);
          pushStatic(
            x,
            y,
            z,
            back[0],
            back[1],
            back[2],
            col[0],
            col[1],
            col[2],
            LEAF_M,
            0.05 + 0.8 * Math.max(0, Math.min(1, (y + 5.2) / 7.0)),
          );
        }
      }
    }

    // 4. Roses
    for (const axis of roses) {
      const cream = rng() < ROSE_CREAM_RATIO;
      const light = cream ? ROSE_CREAM : ROSE_PINK;
      const dark = cream ? ROSE_CREAM_DARK : ROSE_PINK_DARK;
      const frame = flowerFrame(axis, rng() * TAU);
      const ox = DOME_CENTER_X + axis[0] * 1.6;
      const oy = DOME_CENTER_Y + axis[1] * 1.6;
      const oz = DOME_CENTER_Z + axis[2] * 1.6;
      const petals = 15;
      for (let k = 0; k < petals; k += 1) {
        const q = k / (petals - 1);
        const reach = ROSE_SIZE * (0.95 + 0.22 * q);
        const span = 1.35 - 0.5 * q;
        const ns = 5;
        const nu = Math.max(5, Math.round(5 + 5 * q));
        const lean = ((3 + 62 * Math.pow(q, 1.15)) * Math.PI) / 180;
        const sinLean = Math.sin(lean);
        const cosLean = Math.cos(lean);
        for (let is = 0; is < ns; is += 1) {
          const s = 0.25 + (0.75 * is) / (ns - 1);
          const curl = 0.55 * q * smoothstep(0.62, 1.0, s);
          for (let iu = 0; iu < nu; iu += 1) {
            const u = -1 + (2 * iu) / (nu - 1);
            const edge = 1 - 0.2 * Math.pow(Math.abs(u), 2.6);
            const radius =
              0.035 +
              0.11 * q +
              reach * s * edge * sinLean * 0.8 +
              0.11 * curl +
              0.03 * u * (1 - 0.4 * q);
            const height =
              reach * s * edge * cosLean * (1 - 0.12 * q) -
              0.09 * curl +
              0.06 * (1 - q);
            const ang = GOLDEN * k + u * span;
            const lx = radius * Math.cos(ang);
            const ly = height;
            const lz = radius * Math.sin(ang);

            const wx = ox + lx * frame[0][0] + ly * frame[1][0] + lz * frame[2][0];
            const wy = oy + lx * frame[0][1] + ly * frame[1][1] + lz * frame[2][1];
            const wz = oz + lx * frame[0][2] + ly * frame[1][2] + lz * frame[2][2];

            const tone = Math.max(
              0,
              Math.min(1, smoothstep(0.62, 1.0, s) * (0.85 + 0.15 * q) + 0.08 * Math.sin(k * 2.1)),
            );
            const col = mixRgb(dark, light, tone);
            const shade = 1 - 0.4 * smoothstep(0.7, 1.22, radius / ROSE_SIZE);
            const n = norm3([wx - ox, wy - oy, wz - oz]);
            pushStatic(
              wx,
              wy,
              wz,
              n[0],
              n[1],
              n[2],
              col[0] * shade,
              col[1] * shade,
              col[2] * shade,
              ROSE_M,
              0.05 + 0.8 * Math.max(0, Math.min(1, (wy + 5.2) / 7.0)),
            );
          }
        }
      }
    }

    this.staticCount = sTmpMat.length;
    this.sPos = new Float32Array(sTmpPos);
    this.sNrm = new Float32Array(sTmpNrm);
    this.sCol = new Float32Array(sTmpCol);
    this.sMat = new Uint8Array(sTmpMat);
    this.sArrive = new Float32Array(sTmpArr);

    // 5. Lilies (9 flowers)
    this.lilyFrames = new Float32Array(this.lilyCount * 9);
    this.lilyOrigins = new Float32Array(this.lilyCount * 3);
    this.lilySizes = new Float32Array(this.lilyCount);
    this.lilyOffsets = new Float32Array(this.lilyCount);
    this.blooms = new Float32Array(this.lilyCount);
    this.wFrames = new Float32Array(this.lilyCount * 9);
    this.wOrigins = new Float32Array(this.lilyCount * 3);

    const curveBufLen = this.lilyCount * 2 * (LILY_STEPS + 1);
    this.sinT = new Float32Array(curveBufLen);
    this.cosT = new Float32Array(curveBufLen);
    this.rCurve = new Float32Array(curveBufLen);
    this.hCurve = new Float32Array(curveBufLen);

    const lTmpLily: number[] = [];
    const lTmpKind: number[] = [];
    const lTmpStep: number[] = [];
    const lTmpCos: number[] = [];
    const lTmpSin: number[] = [];
    const lTmpAcross: number[] = [];
    const lTmpLift: number[] = [];
    const lTmpTV: number[] = [];
    const lTmpTS: number[] = [];
    const lTmpCol: number[] = [];
    const lTmpMat: number[] = [];
    const lTmpArr: number[] = [];

    const rngLily = createRng(6);
    for (let li = 0; li < this.lilyCount; li += 1) {
      const axis = lilies[li];
      const frame = flowerFrame(axis, rngLily() * TAU);
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          this.lilyFrames[li * 9 + r * 3 + c] = frame[r][c];
        }
      }
      const ox = DOME_CENTER_X + axis[0] * 1.8;
      const oy = DOME_CENTER_Y + axis[1] * 1.8;
      const oz = DOME_CENTER_Z + axis[2] * 1.8;
      this.lilyOrigins[li * 3] = ox;
      this.lilyOrigins[li * 3 + 1] = oy;
      this.lilyOrigins[li * 3 + 2] = oz;
      this.lilySizes[li] = 0.95 + rngLily() * 0.11;
      this.lilyOffsets[li] = rngLily() * TAU;

      const arriveBase = 0.02 + 0.8 * Math.max(0, Math.min(1, (oy + 5.2) / 7.0));

      for (let k = 0; k < 6; k += 1) {
        const kind = k % 2;
        const width = kind ? SEPAL_WIDTH : PETAL_WIDTH;
        const wavePhase = rngLily() * TAU;
        const ns = 16;
        const nv = kind ? 7 : 9;
        const phi = (TAU * k) / 6;
        const cosPhi = Math.cos(phi);
        const sinPhi = Math.sin(phi);

        const freckles = kind ? 16 : 24;
        const fs: number[] = [];
        const fv: number[] = [];
        const fsize: number[] = [];
        for (let f = 0; f < freckles; f += 1) {
          fs.push(0.16 + 0.48 * Math.pow(rngLily(), 0.9));
          fv.push(rngLily() * 1.4 - 0.7);
          fsize.push(0.015 + rngLily() * 0.01);
        }

        for (let is = 0; is < ns; is += 1) {
          const s = is / (ns - 1);
          for (let iv = 0; iv < nv; iv += 1) {
            const v = -1 + (2 * iv) / (nv - 1);
            const surf = lilySurface(s, v, width, wavePhase);
            let col = lilyPetalColor(s, v);

            let bestPeak = 0;
            let bestDs = 0;
            let bestDv = 0;
            let bestSize = 0.015;
            for (let f = 0; f < freckles; f += 1) {
              const ds = ((s - fs[f]) * LILY_LENGTH) / 1.5;
              const dv = (v - fv[f]) * width;
              const bump = Math.exp(-((ds * ds + dv * dv) / (fsize[f] * fsize[f])));
              if (bump > bestPeak) {
                bestPeak = bump;
                bestDs = ds;
                bestDv = dv;
                bestSize = fsize[f];
              }
            }
            const lift = surf.lift + 0.014 * bestPeak;
            const tiltV = surf.tiltV + (0.9 * bestPeak * bestDv) / bestSize;
            const tiltS = surf.tiltS + (0.9 * bestPeak * bestDs) / bestSize;
            col = mixRgb(col, LILY_SPOT, 0.92 * Math.min(1.25 * bestPeak, 1.0));

            lTmpLily.push(li);
            lTmpKind.push(kind);
            lTmpStep.push(Math.round(s * LILY_STEPS));
            lTmpCos.push(cosPhi);
            lTmpSin.push(sinPhi);
            lTmpAcross.push(v * surf.shape * width);
            lTmpLift.push(lift);
            lTmpTV.push(tiltV);
            lTmpTS.push(tiltS);
            lTmpCol.push(col[0], col[1], col[2]);
            lTmpMat.push(LILY_M);
            lTmpArr.push(arriveBase);
          }
        }

        for (let d = 0; d < 3; d += 1) {
          const atS = 0.34 + rngLily() * 0.56;
          const atV = rngLily() * 1.4 - 0.7;
          const rad = 0.022 + rngLily() * 0.012;
          const surf = lilySurface(atS, atV, width, wavePhase);
          const col = mixRgb(lilyPetalColor(atS, atV), [255, 250, 255], 0.45);
          lTmpLily.push(li);
          lTmpKind.push(kind);
          lTmpStep.push(Math.round(atS * LILY_STEPS));
          lTmpCos.push(cosPhi);
          lTmpSin.push(sinPhi);
          lTmpAcross.push(atV * surf.shape * width);
          lTmpLift.push(surf.lift + 0.012 + 0.75 * rad);
          lTmpTV.push(0.4);
          lTmpTS.push(-0.4);
          lTmpCol.push(col[0], col[1], col[2]);
          lTmpMat.push(DEW_M);
          lTmpArr.push(arriveBase);
        }
      }
    }

    this.lilyPtCount = lTmpLily.length;
    this.lLily = new Uint8Array(lTmpLily);
    this.lKind = new Uint8Array(lTmpKind);
    this.lStep = new Uint16Array(lTmpStep);
    this.lCosPhi = new Float32Array(lTmpCos);
    this.lSinPhi = new Float32Array(lTmpSin);
    this.lAcross = new Float32Array(lTmpAcross);
    this.lLift = new Float32Array(lTmpLift);
    this.lTiltV = new Float32Array(lTmpTV);
    this.lTiltS = new Float32Array(lTmpTS);
    this.lCol = new Float32Array(lTmpCol);
    this.lMat = new Uint8Array(lTmpMat);
    this.lArrive = new Float32Array(lTmpArr);

    // 6. Stamen template (flat typed arrays)
    const stPosTmp: number[] = [];
    const stNrmTmp: number[] = [];
    const stColTmp: number[] = [];
    for (let k = 0; k < 7; k += 1) {
      const angle = (TAU * (k + 0.5)) / 6;
      const isPistil = k === 6;
      const out0 = Math.cos(angle);
      const out2 = Math.sin(angle);
      const reach = isPistil ? 0.9 : 0.72;
      const spread = isPistil ? 0.14 : 0.46;
      const p0: [number, number, number] = [0, 0.05, 0];
      const p1: [number, number, number] = [out0 * 0.17 * spread, reach * 0.4, out2 * 0.17 * spread];
      const p2: [number, number, number] = [out0 * 0.38 * spread, reach * 0.8, out2 * 0.38 * spread];
      const p3: [number, number, number] = [out0 * spread, reach, out2 * spread];
      for (let i = 0; i < 10; i += 1) {
        const pt = bezierPoint(p0, p1, p2, p3, i / 9);
        stPosTmp.push(pt[0], pt[1], pt[2]);
        stNrmTmp.push(out0, 0.4, out2);
        stColTmp.push(FILAMENT_COLOR[0], FILAMENT_COLOR[1], FILAMENT_COLOR[2]);
      }
      if (isPistil) {
        for (let i = 0; i < 20; i += 1) {
          const b = norm3([randNormal(rng), randNormal(rng), randNormal(rng)]);
          stPosTmp.push(p3[0] + b[0] * 0.055, p3[1] + b[1] * 0.035, p3[2] + b[2] * 0.055);
          stNrmTmp.push(b[0], b[1], b[2]);
          stColTmp.push(STIGMA_COLOR[0], STIGMA_COLOR[1], STIGMA_COLOR[2]);
        }
      } else {
        const tangent = cross3([0, 1, 0], [out0, 0, out2]);
        for (let i = 0; i < 6; i += 1) {
          const along = -1 + (2 * i) / 5;
          stPosTmp.push(
            p3[0] + 0.1 * along * tangent[0],
            p3[1] - 0.03 * along * along,
            p3[2] + 0.1 * along * tangent[2],
          );
          stNrmTmp.push(0, 1, 0);
          stColTmp.push(ANTHER_COLOR[0], ANTHER_COLOR[1], ANTHER_COLOR[2]);
        }
      }
    }
    this.stamenCount = stPosTmp.length / 3;
    this.stPos = new Float32Array(stPosTmp);
    this.stNrm = new Float32Array(stNrmTmp);
    this.stCol = new Float32Array(stColTmp);

    // 7. Blue Morpho Butterfly (flat typed arrays)
    const half = BUTTERFLY_SPAN / 2;
    const stepW = 0.05;
    const wxTmp: number[] = [];
    const wzTmp: number[] = [];
    const wColTmp: number[] = [];
    for (let gx = stepW; gx < 1.1; gx += stepW) {
      for (let gz = -1.0; gz < 1.0; gz += stepW) {
        const r = Math.hypot(gx, gz);
        const deg = (Math.atan2(gz, gx) * 180) / Math.PI;
        const fore = interpArray(
          deg,
          [-12, 2, 22, 42, 58, 72],
          [0.4, 0.74, 0.96, 1.08, 0.8, 0.0],
        );
        const hind = interpArray(
          deg,
          [-84, -70, -48, -28, -8, 6],
          [0.0, 0.55, 0.8, 0.8, 0.66, 0.0],
        );
        const limit = Math.max(fore, hind);
        if (r >= limit) continue;
        const q = r / limit;
        let col = mixRgb(MORPHO_LIGHT, MORPHO_BLUE, smoothstep(0.1, 0.62, q));
        col = mixRgb(col, MORPHO_EDGE, smoothstep(0.8, 0.88, q));
        const spot =
          smoothstep(0.9, 0.93, q) * (Math.sin(deg * 0.42) > 0.75 ? 1 : 0);
        col = mixRgb(col, [230, 240, 255], spot);
        wxTmp.push(gx * half);
        wzTmp.push(gz * half);
        wColTmp.push(col[0], col[1], col[2]);
      }
    }
    this.wingCount = wxTmp.length;
    this.wX = new Float32Array(wxTmp);
    this.wZ = new Float32Array(wzTmp);
    this.wCol = new Float32Array(wColTmp);

    const bPosTmp: number[] = [];
    const bNrmTmp: number[] = [];
    const bColTmp: number[] = [];
    for (let i = 0; i < 16; i += 1) {
      const z = (-0.52 + (0.98 * i) / 15) * half;
      bPosTmp.push(0, 0.02 * half, z);
      bNrmTmp.push(0, 1, 0);
      bColTmp.push(92, 70, 62);
    }
    this.bodyCount = bPosTmp.length / 3;
    this.bPos = new Float32Array(bPosTmp);
    this.bNrm = new Float32Array(bNrmTmp);
    this.bCol = new Float32Array(bColTmp);
  }

  public resize(
    cssWidth: number,
    cssHeight: number,
    ctx: CanvasRenderingContext2D,
  ): { renderW: number; renderH: number } {
    // Cap internal render resolution at ~960px on the longest edge so putImageData stays < 0.6ms at 60fps
    const scaleDown = Math.min(1, 960 / Math.max(cssWidth, cssHeight, 1));
    this.width = Math.max(240, Math.round(cssWidth * scaleDown));
    this.height = Math.max(240, Math.round(cssHeight * scaleDown));

    const fontPx = Math.max(7, Math.round(Math.min(this.width, this.height) * 0.0105));
    const font = `700 ${fontPx}px ui-monospace, "Cascadia Mono", Consolas, "JetBrains Mono", monospace`;
    ctx.font = font;
    this.cellW = Math.max(5, Math.ceil(ctx.measureText('0').width));
    this.cellH = Math.max(8, Math.round(fontPx * 1.1));
    this.cols = Math.ceil(this.width / this.cellW);
    this.rows = Math.ceil(this.height / this.cellH);
    this.imgW = this.cols * this.cellW;
    this.imgH = this.rows * this.cellH;
    this.cx = this.imgW / 2;
    this.cy = this.imgH / 2;

    const refExtent = Math.min(this.imgW, this.imgH * 0.66);
    this.focal = (refExtent * CAMERA_DISTANCE) / 5.4;

    const total = this.rows * this.cols;
    this.zBuf = new Float32Array(total);
    this.rBuf = new Float32Array(total);
    this.gBuf = new Float32Array(total);
    this.bBuf = new Float32Array(total);
    this.cntBuf = new Uint16Array(total);
    this.matBuf = new Uint8Array(total);
    this.glintBuf = new Float32Array(total);
    this.contactBuf = new Float32Array(total);

    this.imageData = ctx.createImageData(this.imgW, this.imgH);
    this.pixelU32 = new Uint32Array(this.imageData.data.buffer);

    this.buildGlyphAtlas(font);
    this.buildIntroDust();

    return { renderW: this.imgW, renderH: this.imgH };
  }

  private buildGlyphAtlas(font: string) {
    const charSet = new Set<string>();
    for (const group of TOKENS) {
      for (const t of group) {
        for (const ch of t) charSet.add(ch);
      }
    }
    this.uniqueChars = Array.from(charSet).sort();
    this.blankCharIdx = this.uniqueChars.indexOf(' ');
    this.glyphMasks = [];

    const off = document.createElement('canvas');
    off.width = this.cellW;
    off.height = this.cellH;
    const octx = off.getContext('2d');
    if (octx) {
      octx.font = font;
      octx.textBaseline = 'middle';
      for (const ch of this.uniqueChars) {
        octx.clearRect(0, 0, this.cellW, this.cellH);
        octx.fillStyle = '#ffffff';
        octx.fillText(ch, 0, this.cellH * 0.54);
        const data = octx.getImageData(0, 0, this.cellW, this.cellH).data;
        const mask = new Uint8Array(this.cellW * this.cellH);
        for (let i = 0; i < mask.length; i += 1) {
          mask[i] = data[i * 4 + 3];
        }
        this.glyphMasks.push(mask);
      }
    }

    this.tokenLookup = [];
    for (const group of TOKENS) {
      for (const t of group) {
        const arr = new Int16Array(t.length);
        for (let i = 0; i < t.length; i += 1) {
          arr[i] = this.uniqueChars.indexOf(t[i]);
        }
        this.tokenLookup.push(arr);
      }
    }
  }

  private buildIntroDust() {
    const rng = createRng(5);
    const trailX = new Float32Array(240);
    const trailY = new Float32Array(240);
    const tilt = (CAMERA_TILT * Math.PI) / 180;
    const sinT = Math.sin(tilt);
    const cosT = Math.cos(tilt);

    for (let i = 0; i < 240; i += 1) {
      const u = i / 239;
      writeButterflyPath((u - 1) * INTRO_SECONDS, this.bScratch, 0);
      const bx = this.bScratch[0];
      const by = this.bScratch[1];
      const bz = this.bScratch[2];
      const zoom = this.focal / (CAMERA_DISTANCE - by * sinT - bz * cosT);
      const lifted = by * cosT - bz * sinT + CENTER_HEIGHT;
      trailX[i] = this.cx + zoom * bx;
      trailY[i] = this.cy - zoom * lifted;
    }

    const dK: number[] = [];
    const dI: number[] = [];
    const dLX: number[] = [];
    const dLY: number[] = [];
    const dDX: number[] = [];
    const dDY: number[] = [];
    const dA: number[] = [];

    const totalDust = 2800;
    const strideStatic = Math.max(1, Math.floor(this.staticCount / (totalDust * 0.55)));
    for (let i = 0; i < this.staticCount; i += strideStatic) {
      const arrive =
        INTRO_FLIGHT +
        Math.max(0, Math.min(1, this.sArrive[i] + (rng() * 0.06 - 0.03))) *
          (0.98 - INTRO_FLIGHT);
      const launch = Math.max(0, Math.min(1, arrive - INTRO_FLIGHT));
      const idxF = launch * 239;
      const i0 = Math.min(238, Math.floor(idxF));
      const frac = idxF - i0;
      const lx = trailX[i0] * (1 - frac) + trailX[i0 + 1] * frac;
      const ly = trailY[i0] * (1 - frac) + trailY[i0 + 1] * frac;
      dK.push(0);
      dI.push(i);
      dLX.push(lx + randNormal(rng) * 0.022 * this.imgW);
      dLY.push(ly + randNormal(rng) * 0.022 * this.imgW);
      dDX.push(randNormal(rng) * 0.1 * this.imgW);
      dDY.push((0.02 + rng() * 0.14) * this.imgW);
      dA.push(arrive);
    }

    const strideLily = Math.max(1, Math.floor(this.lilyPtCount / (totalDust * 0.45)));
    for (let i = 0; i < this.lilyPtCount; i += strideLily) {
      const arrive =
        INTRO_FLIGHT +
        Math.max(0, Math.min(1, this.lArrive[i] + (rng() * 0.06 - 0.03))) *
          (0.98 - INTRO_FLIGHT);
      const launch = Math.max(0, Math.min(1, arrive - INTRO_FLIGHT));
      const idxF = launch * 239;
      const i0 = Math.min(238, Math.floor(idxF));
      const frac = idxF - i0;
      const lx = trailX[i0] * (1 - frac) + trailX[i0 + 1] * frac;
      const ly = trailY[i0] * (1 - frac) + trailY[i0 + 1] * frac;
      dK.push(1);
      dI.push(i);
      dLX.push(lx + randNormal(rng) * 0.022 * this.imgW);
      dLY.push(ly + randNormal(rng) * 0.022 * this.imgW);
      dDX.push(randNormal(rng) * 0.1 * this.imgW);
      dDY.push((0.02 + rng() * 0.14) * this.imgW);
      dA.push(arrive);
    }

    this.dustCount = dK.length;
    this.dKind = new Uint8Array(dK);
    this.dIdx = new Int32Array(dI);
    this.dLaunchX = new Float32Array(dLX);
    this.dLaunchY = new Float32Array(dLY);
    this.dDriftX = new Float32Array(dDX);
    this.dDriftY = new Float32Array(dDY);
    this.dArrive = new Float32Array(dA);
  }

  public renderFrame(ctx: CanvasRenderingContext2D, seconds: number): BouquetMetrics {
    const imageData = this.imageData;
    const pixels = this.pixelU32;
    if (!imageData || !pixels) {
      return { angleDeg: 0, bloomPct: 0, letters: 0 };
    }

    this.zBuf.fill(1e9);
    this.rBuf.fill(0);
    this.gBuf.fill(0);
    this.bBuf.fill(0);
    this.cntBuf.fill(0);
    this.matBuf.fill(EMPTY_M);
    this.glintBuf.fill(0);

    const t = seconds / INTRO_SECONDS;
    const phase = TAU * ((((seconds - INTRO_SECONDS) / LOOP_SECONDS) % 1 + 1) % 1);
    const bSeconds = t < 1 ? (t - 1) * INTRO_SECONDS : (phase * LOOP_SECONDS) / TAU;
    const yaw = phase + CLOSEUP_SLOWDOWN * Math.sin(phase) + (START_ANGLE * Math.PI) / 180;
    const tilt = (CAMERA_TILT * Math.PI) / 180;

    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cx = Math.cos(tilt);
    const sx = Math.sin(tilt);

    const t00 = cy;
    const t01 = sx * sy;
    const t02 = -cx * sy;
    const t10 = 0;
    const t11 = cx;
    const t12 = sx;
    const t20 = sy;
    const t21 = -sx * cy;
    const t22 = cx * cy;

    // Closeness closeup zoom during the 11s loop (smoothly zooms onto hero lily & returns)
    let close = 0;
    if (t >= 1) {
      const u = phase / TAU;
      close =
        smoothstep(CLOSEUP_TIMES[0], CLOSEUP_TIMES[1], u) *
        smoothstep(CLOSEUP_TIMES[3], CLOSEUP_TIMES[2], u);
    }
    const zoom = Math.pow(CLOSEUP_ZOOM, close);
    const shift = (1 - 1 / zoom) / (1 - 1 / CLOSEUP_ZOOM);

    // Hero lily center in world space
    const hBase = CLOSEUP_LILY * 3;
    const hfBase = CLOSEUP_LILY * 9;
    const hxLocal = this.lilyOrigins[hBase] + this.lilyFrames[hfBase + 3] * 0.45;
    const hyLocal = this.lilyOrigins[hBase + 1] + this.lilyFrames[hfBase + 4] * 0.45;
    const hzLocal = this.lilyOrigins[hBase + 2] + this.lilyFrames[hfBase + 5] * 0.45;
    const heroX = hxLocal * t00 + hyLocal * t10 + hzLocal * t20;
    const heroY = hxLocal * t01 + hyLocal * t11 + hzLocal * t21;
    const panX = heroX * shift;
    const panY = -CENTER_HEIGHT * (1 - shift) + heroY * shift;

    // Lily bloom curves
    let bloomSum = 0;
    for (let li = 0; li < this.lilyCount; li += 1) {
      const order = (0.3 * (this.lilyCount - 1 - li)) / Math.max(1, this.lilyCount - 1);
      const opened = smoothstep(
        0,
        1,
        ((t - BLOOM_START) / (BLOOM_END - BLOOM_START)) * 1.3 - order,
      );
      const b =
        opened * (1 - BREATH * (0.5 + 0.5 * Math.sin(2 * phase + this.lilyOffsets[li])));
      this.blooms[li] = b;
      bloomSum += b;
    }

    const knots = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
    const closedDeg = [24, 14, 4, -4, -10, -15];
    const openDeg0 = [22, 38, 56, 76, 108, 158];
    const openDeg1 = [26, 43, 64, 88, 124, 176];
    const stepLen = LILY_LENGTH / LILY_STEPS;

    for (let li = 0; li < this.lilyCount; li += 1) {
      const b = this.blooms[li];
      for (let kind = 0; kind < 2; kind += 1) {
        const openArr = kind === 0 ? openDeg0 : openDeg1;
        const base = (li * 2 + kind) * (LILY_STEPS + 1);
        let rAcc = 0.05;
        let hAcc = 0;
        for (let st = 0; st <= LILY_STEPS; st += 1) {
          const s = st / LILY_STEPS;
          const cl = interpArray(s, knots, closedDeg);
          const op = interpArray(s, knots, openArr);
          const th = ((cl + (op - cl) * b) * Math.PI) / 180;
          const sn = Math.sin(th);
          const cs = Math.cos(th);
          this.sinT[base + st] = sn;
          this.cosT[base + st] = cs;
          rAcc += sn * stepLen;
          hAcc += cs * stepLen;
          this.rCurve[base + st] = rAcc > 0.01 ? rAcc : 0.01;
          this.hCurve[base + st] = hAcc;
        }
      }
    }

    const cols = this.cols;
    const rows = this.rows;
    const cellW = this.cellW;
    const cellH = this.cellH;
    const focalZoom = this.focal * zoom;
    const cxScreen = this.cx;
    const cyScreen = this.cy;
    const zBuf = this.zBuf;
    const rBuf = this.rBuf;
    const gBuf = this.gBuf;
    const bBuf = this.bBuf;
    const cntBuf = this.cntBuf;
    const matBuf = this.matBuf;
    const glintBuf = this.glintBuf;

    // Hot zero-allocation point rasterizer
    const plot = (
      wx: number,
      wy: number,
      wz: number,
      nx0: number,
      ny0: number,
      nz0: number,
      cr: number,
      cg: number,
      cb: number,
      mat: number,
      freshGlow: number,
    ) => {
      const depth = CAMERA_DISTANCE - wz;
      if (depth <= 0.5) return;
      const scale = focalZoom / depth;
      const col = ((cxScreen + scale * (wx - panX)) / cellW) | 0;
      if (col < 0 || col >= cols) return;
      const row = ((cyScreen - scale * (wy - panY)) / cellH) | 0;
      if (row < 0 || row >= rows) return;

      const cell = row * cols + col;
      const zCur = zBuf[cell];
      if (depth > zCur + 0.06) return;

      const vx = -wx;
      const vy = -wy;
      const vz = depth;
      const invV = 1 / (Math.hypot(vx, vy, vz) || 1);
      const uvx = vx * invV;
      const uvy = vy * invV;
      const uvz = vz * invV;

      let nx = nx0;
      let ny = ny0;
      let nz = nz0;
      let facing = nx * uvx + ny * uvy + nz * uvz;
      if (facing < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
        facing = -facing;
      }

      const key = nx * KL0 + ny * KL1 + nz * KL2;
      const diffuse = key > -0.35 ? (key + 0.35) / 1.35 : 0;
      const rimDot = nx * RL0 + ny * RL1 + nz * RL2;
      const oneMinusF = 1 - facing;
      const rim = rimDot > 0 ? rimDot * oneMinusF * oneMinusF : 0;

      const hx = KL0 + uvx;
      const hy = KL1 + uvy;
      const hz = KL2 + uvz;
      const hDot = nx * hx + ny * hy + nz * hz;
      let mirror = hDot > 0 ? hDot / (Math.hypot(hx, hy, hz) || 1) : 0;
      // mirror^24 via fast squaring (no Math.pow)
      const m2 = mirror * mirror;
      const m4 = m2 * m2;
      const m8 = m4 * m4;
      const m24 = m8 * m8 * m8;

      const amb = AMBIENT_BY_MAT[mat];
      const shine = SHINE_BY_MAT[mat];
      const light = amb + (1.1 - amb) * diffuse + 0.3 * rim;

      let sr = cr * light;
      let sg = cg * light;
      let sb = cb * light;

      if (mat === LILY_M || mat === DEW_M) {
        const shRaw = 1.05 - light;
        const shadow = (shRaw <= 0 ? 0 : shRaw >= 0.5 ? 0.5 : shRaw) * 2.0;
        sr *= 1 + shadow * PETAL_SHADOW_R;
        sg *= 1 + shadow * PETAL_SHADOW_G;
        sb *= 1 + shadow * PETAL_SHADOW_B;
      }

      const spec = 255 * shine * m24;
      sr += spec;
      sg += spec;
      sb += spec;

      if (freshGlow > 0) {
        const f = 0.7 * freshGlow;
        sr += (255 - sr) * f;
        sg += (244 - sg) * f;
        sb += (248 - sb) * f;
      }

      const glint = mat === DEW_M ? smoothstep(0.9, 0.985, mirror) : 0;

      if (depth < zCur - 0.04) {
        zBuf[cell] = depth;
        rBuf[cell] = sr;
        gBuf[cell] = sg;
        bBuf[cell] = sb;
        cntBuf[cell] = 1;
        matBuf[cell] = mat;
        glintBuf[cell] = glint;
      } else {
        if (depth < zCur) {
          zBuf[cell] = depth;
          matBuf[cell] = mat;
        }
        rBuf[cell] += sr;
        gBuf[cell] += sg;
        bBuf[cell] += sb;
        cntBuf[cell] += 1;
        if (glint > glintBuf[cell]) glintBuf[cell] = glint;
      }
    };

    // 1. Static bouquet
    for (let i = 0; i < this.staticCount; i += 1) {
      let fresh = 0;
      if (t < 1) {
        const age = (t - (INTRO_FLIGHT + this.sArrive[i] * (0.98 - INTRO_FLIGHT))) * INTRO_SECONDS;
        if (age < 0) continue;
        fresh = Math.exp(-age / INTRO_GLOW);
      }
      const i3 = i * 3;
      const px = this.sPos[i3];
      const py = this.sPos[i3 + 1];
      const pz = this.sPos[i3 + 2];
      const nx = this.sNrm[i3];
      const ny = this.sNrm[i3 + 1];
      const nz = this.sNrm[i3 + 2];
      plot(
        px * t00 + py * t10 + pz * t20,
        px * t01 + py * t11 + pz * t21,
        px * t02 + py * t12 + pz * t22,
        nx * t00 + ny * t10 + nz * t20,
        nx * t01 + ny * t11 + nz * t21,
        nx * t02 + ny * t12 + nz * t22,
        this.sCol[i3],
        this.sCol[i3 + 1],
        this.sCol[i3 + 2],
        this.sMat[i],
        fresh,
      );
    }

    // 2. Lily world frames
    for (let li = 0; li < this.lilyCount; li += 1) {
      const fBase = li * 9;
      for (let r = 0; r < 3; r += 1) {
        const fx = this.lilyFrames[fBase + r * 3];
        const fy = this.lilyFrames[fBase + r * 3 + 1];
        const fz = this.lilyFrames[fBase + r * 3 + 2];
        this.wFrames[fBase + r * 3] = fx * t00 + fy * t10 + fz * t20;
        this.wFrames[fBase + r * 3 + 1] = fx * t01 + fy * t11 + fz * t21;
        this.wFrames[fBase + r * 3 + 2] = fx * t02 + fy * t12 + fz * t22;
      }
      const ox = this.lilyOrigins[li * 3];
      const oy = this.lilyOrigins[li * 3 + 1];
      const oz = this.lilyOrigins[li * 3 + 2];
      this.wOrigins[li * 3] = ox * t00 + oy * t10 + oz * t20;
      this.wOrigins[li * 3 + 1] = ox * t01 + oy * t11 + oz * t21;
      this.wOrigins[li * 3 + 2] = ox * t02 + oy * t12 + oz * t22;
    }

    // 3. Lily petals & dew
    for (let i = 0; i < this.lilyPtCount; i += 1) {
      let fresh = 0;
      if (t < 1) {
        const age = (t - (INTRO_FLIGHT + this.lArrive[i] * (0.98 - INTRO_FLIGHT))) * INTRO_SECONDS;
        if (age < 0) continue;
        fresh = Math.exp(-age / INTRO_GLOW);
      }
      const li = this.lLily[i];
      const kind = this.lKind[i];
      const key = (li * 2 + kind) * (LILY_STEPS + 1) + this.lStep[i];
      const sn = this.sinT[key];
      const cs = this.cosT[key];
      const lift = this.lLift[i];
      const radial = this.rCurve[key] - lift * cs;
      const height = this.hCurve[key] + lift * sn;
      const across = this.lAcross[i] * (0.55 + 0.45 * this.blooms[li]);
      const c = this.lCosPhi[i];
      const s = this.lSinPhi[i];
      const sz = this.lilySizes[li];

      const lx = (radial * c - across * s) * sz;
      const ly = height * sz;
      const lz = (radial * s + across * c) * sz;

      const fBase = li * 9;
      const f0 = this.wFrames[fBase];
      const f1 = this.wFrames[fBase + 1];
      const f2 = this.wFrames[fBase + 2];
      const f3 = this.wFrames[fBase + 3];
      const f4 = this.wFrames[fBase + 4];
      const f5 = this.wFrames[fBase + 5];
      const f6 = this.wFrames[fBase + 6];
      const f7 = this.wFrames[fBase + 7];
      const f8 = this.wFrames[fBase + 8];

      const wx = this.wOrigins[li * 3] + lx * f0 + ly * f3 + lz * f6;
      const wy = this.wOrigins[li * 3 + 1] + lx * f1 + ly * f4 + lz * f7;
      const wz = this.wOrigins[li * 3 + 2] + lx * f2 + ly * f5 + lz * f8;

      const along = this.lTiltS[i];
      const side = this.lTiltV[i];
      const nr = along * sn - cs;
      const nh = sn + along * cs;
      const lnx = nr * c - side * s;
      const lny = nh;
      const lnz = nr * s + side * c;

      const wnx = lnx * f0 + lny * f3 + lnz * f6;
      const wny = lnx * f1 + lny * f4 + lnz * f7;
      const wnz = lnx * f2 + lny * f5 + lnz * f8;
      const invN = 1 / (Math.hypot(wnx, wny, wnz) || 1);

      const i3 = i * 3;
      plot(
        wx,
        wy,
        wz,
        wnx * invN,
        wny * invN,
        wnz * invN,
        this.lCol[i3],
        this.lCol[i3 + 1],
        this.lCol[i3 + 2],
        this.lMat[i],
        fresh,
      );
    }

    // 4. Stamens
    for (let li = 0; li < this.lilyCount; li += 1) {
      let fresh = 0;
      if (t < 1) {
        const oy = this.lilyOrigins[li * 3 + 1];
        const arrive =
          INTRO_FLIGHT +
          (0.02 + 0.8 * Math.max(0, Math.min(1, (oy + 5.2) / 7.0))) *
            (0.98 - INTRO_FLIGHT);
        const age = (t - arrive) * INTRO_SECONDS;
        if (age < 0) continue;
        fresh = Math.exp(-age / INTRO_GLOW);
      }
      const grow = 0.35 + 0.65 * this.blooms[li];
      const g2 = grow * grow;
      const sz = this.lilySizes[li];
      const fBase = li * 9;
      const f0 = this.wFrames[fBase];
      const f1 = this.wFrames[fBase + 1];
      const f2 = this.wFrames[fBase + 2];
      const f3 = this.wFrames[fBase + 3];
      const f4 = this.wFrames[fBase + 4];
      const f5 = this.wFrames[fBase + 5];
      const f6 = this.wFrames[fBase + 6];
      const f7 = this.wFrames[fBase + 7];
      const f8 = this.wFrames[fBase + 8];
      const ox = this.wOrigins[li * 3];
      const oy = this.wOrigins[li * 3 + 1];
      const oz = this.wOrigins[li * 3 + 2];

      for (let i = 0; i < this.stamenCount; i += 1) {
        const i3 = i * 3;
        const lx = this.stPos[i3] * g2 * sz;
        const ly = this.stPos[i3 + 1] * grow * sz;
        const lz = this.stPos[i3 + 2] * g2 * sz;
        const nx = this.stNrm[i3];
        const ny = this.stNrm[i3 + 1];
        const nz = this.stNrm[i3 + 2];
        plot(
          ox + lx * f0 + ly * f3 + lz * f6,
          oy + lx * f1 + ly * f4 + lz * f7,
          oz + lx * f2 + ly * f5 + lz * f8,
          nx * f0 + ny * f3 + nz * f6,
          nx * f1 + ny * f4 + nz * f7,
          nx * f2 + ny * f5 + nz * f8,
          this.stCol[i3],
          this.stCol[i3 + 1],
          this.stCol[i3 + 2],
          STAMEN_M,
          fresh,
        );
      }
    }

    // 5. Blue Morpho Butterfly
    const beat = Math.sin(BUTTERFLY_FLAPS * phase);
    const flap = ((24 + 40 * beat) * Math.PI) / 180;
    const cf = Math.cos(flap);
    const sf = Math.sin(flap);

    writeButterflyPath(bSeconds, this.bScratch, 0);
    writeButterflyPath(bSeconds - 0.04, this.bScratch, 3);
    writeButterflyPath(bSeconds + 0.04, this.bScratch, 6);

    let ah0 = this.bScratch[6] - this.bScratch[3];
    let ah1 = (this.bScratch[7] - this.bScratch[4]) * 0.6;
    let ah2 = this.bScratch[8] - this.bScratch[5];
    const ahInv = 1 / (Math.hypot(ah0, ah1, ah2) || 1);
    ah0 *= ahInv;
    ah1 *= ahInv;
    ah2 *= ahInv;

    // cross([-0.15, 1.0, 0.75], ahead)
    let bs0 = 1.0 * ah2 - 0.75 * ah1;
    let bs1 = 0.75 * ah0 - -0.15 * ah2;
    let bs2 = -0.15 * ah1 - 1.0 * ah0;
    const bsInv = 1 / (Math.hypot(bs0, bs1, bs2) || 1);
    bs0 *= bsInv;
    bs1 *= bsInv;
    bs2 *= bsInv;

    const bu0 = ah1 * bs2 - ah2 * bs1;
    const bu1 = ah2 * bs0 - ah0 * bs2;
    const bu2 = ah0 * bs1 - ah1 * bs0;

    const bx0 = this.bScratch[0];
    const by0 = this.bScratch[1] - 0.05 * beat;
    const bz0 = this.bScratch[2];

    const plotWing = (
      lx: number,
      ly: number,
      lz: number,
      lnx: number,
      lny: number,
      lnz: number,
      r: number,
      g: number,
      b: number,
    ) => {
      const px = bx0 + lx * bs0 + ly * bu0 + lz * ah0;
      const py = by0 + lx * bs1 + ly * bu1 + lz * ah1;
      const pz = bz0 + lx * bs2 + ly * bu2 + lz * ah2;
      const nx1 = lnx * bs0 + lny * bu0 + lnz * ah0;
      const ny1 = lnx * bs1 + lny * bu1 + lnz * ah1;
      const nz1 = lnx * bs2 + lny * bu2 + lnz * ah2;
      plot(
        px,
        py * cx - pz * sx,
        py * sx + pz * cx,
        nx1,
        ny1 * cx - nz1 * sx,
        ny1 * sx + nz1 * cx,
        r,
        g,
        b,
        WING_M,
        0,
      );
    };

    for (let i = 0; i < this.wingCount; i += 1) {
      const wpx = this.wX[i];
      const wpz = this.wZ[i];
      const i3 = i * 3;
      const r = this.wCol[i3];
      const g = this.wCol[i3 + 1];
      const b = this.wCol[i3 + 2];
      plotWing(wpx * cf, wpx * sf, wpz, -sf, cf, 0, r, g, b);
      plotWing(-wpx * cf, wpx * sf, wpz, sf, cf, 0, r, g, b);
    }
    for (let i = 0; i < this.bodyCount; i += 1) {
      const i3 = i * 3;
      plotWing(
        this.bPos[i3],
        this.bPos[i3 + 1],
        this.bPos[i3 + 2],
        this.bNrm[i3],
        this.bNrm[i3 + 1],
        this.bNrm[i3 + 2],
        this.bCol[i3],
        this.bCol[i3 + 1],
        this.bCol[i3 + 2],
      );
    }

    // Contact outline darkening
    for (let r = 0; r < rows; r += 1) {
      const rowOff = r * cols;
      for (let c = 0; c < cols; c += 1) {
        const idx = rowOff + c;
        const z = zBuf[idx];
        if (z > 1e8) {
          this.contactBuf[idx] = 1;
          continue;
        }
        const zUp = r > 0 && zBuf[idx - cols] < 1e8 ? zBuf[idx - cols] : 99;
        const zDn = r + 1 < rows && zBuf[idx + cols] < 1e8 ? zBuf[idx + cols] : 99;
        const zLt = c > 0 && zBuf[idx - 1] < 1e8 ? zBuf[idx - 1] : 99;
        const zRt = c + 1 < cols && zBuf[idx + 1] < 1e8 ? zBuf[idx + 1] : 99;
        const closest = Math.min(zUp, zDn, zLt, zRt);
        this.contactBuf[idx] = 1 - OUTLINE * smoothstep(0.1, 0.5, z - closest);
      }
    }

    // Fill pixel buffer with #050505 + ASCII glyph masks
    pixels.fill(0xff050505);
    const imgW = this.imgW;
    let letters = 0;

    for (let r = 0; r < rows; r += 1) {
      const rowOff = r * cols;
      const heightFade =
        close > 0 ? 1 - 0.92 * close * smoothstep(0.76, 0.93, (r + 0.5) / rows) : 1;
      for (let c = 0; c < cols; c += 1) {
        const idx = rowOff + c;
        const cnt = cntBuf[idx];
        if (cnt === 0) continue;

        const shadeMul = (this.contactBuf[idx] * BRIGHTNESS * heightFade) / cnt;
        let cr = rBuf[idx] * shadeMul;
        let cg = gBuf[idx] * shadeMul;
        let cb = bBuf[idx] * shadeMul;

        const glint = glintBuf[idx] > 1 ? 1 : glintBuf[idx];
        if (glint > 0) {
          cr += (255 - cr) * glint;
          cg += (255 - cg) * glint;
          cb += (255 - cb) * glint;
        }

        const light = cr * 0.3 + cg * 0.59 + cb * 0.11;
        if (light < 6) continue;

        const mat = glint > 0.45 ? DEW_M : matBuf[idx];
        const tier = (light > 52 ? 1 : 0) + (light > 118 ? 1 : 0);
        const tok = this.tokenLookup[mat * 3 + tier];
        const chIdx = tok[(c + 5 * r) % tok.length];
        if (chIdx === this.blankCharIdx || chIdx < 0) continue;

        letters += 1;
        const mask = this.glyphMasks[chIdx];
        const rr = cr > 255 ? 255 : cr < 0 ? 0 : cr | 0;
        const gg = cg > 255 ? 255 : cg < 0 ? 0 : cg | 0;
        const bb = cb > 255 ? 255 : cb < 0 ? 0 : cb | 0;

        const baseX = c * cellW;
        const baseY = r * cellH;
        for (let py = 0; py < cellH; py += 1) {
          const dstRow = (baseY + py) * imgW + baseX;
          const mRow = py * cellW;
          for (let px = 0; px < cellW; px += 1) {
            const k = CELL_FILL + ((1 - CELL_FILL) * mask[mRow + px]) / 255;
            const pr = (rr * k) | 0;
            const pg = (gg * k) | 0;
            const pb = (bb * k) | 0;
            pixels[dstRow + px] =
              (255 << 24) |
              ((pb > 5 ? pb : 5) << 16) |
              ((pg > 5 ? pg : 5) << 8) |
              (pr > 5 ? pr : 5);
          }
        }
      }
    }

    // Write intro cyan dust particles directly into pixelU32 (zero fillStyle/fillRect overhead!)
    if (t < 1) {
      const dot = Math.max(2, Math.round((2.6 * Math.min(this.imgW, this.imgH)) / 900));
      const maxX = this.imgW - dot;
      const maxY = this.imgH - dot;

      for (let di = 0; di < this.dustCount; di += 1) {
        const p = 1 + (t - this.dArrive[di]) / INTRO_FLIGHT;
        if (p <= 0 || p >= 1) continue;

        let wx = 0;
        let wy = 0;
        let wz = 0;
        let colR = DUST_R;
        let colG = DUST_G;
        let colB = DUST_B;

        const idx = this.dIdx[di];
        if (this.dKind[di] === 0) {
          const i3 = idx * 3;
          const px = this.sPos[i3];
          const py = this.sPos[i3 + 1];
          const pz = this.sPos[i3 + 2];
          wx = px * t00 + py * t10 + pz * t20;
          wy = px * t01 + py * t11 + pz * t21;
          wz = px * t02 + py * t12 + pz * t22;
          colR = this.sCol[i3];
          colG = this.sCol[i3 + 1];
          colB = this.sCol[i3 + 2];
        } else {
          const li = this.lLily[idx];
          const kind = this.lKind[idx];
          const key = (li * 2 + kind) * (LILY_STEPS + 1) + this.lStep[idx];
          const sn = this.sinT[key];
          const cs = this.cosT[key];
          const lift = this.lLift[idx];
          const radial = this.rCurve[key] - lift * cs;
          const height = this.hCurve[key] + lift * sn;
          const across = this.lAcross[idx] * (0.55 + 0.45 * this.blooms[li]);
          const c = this.lCosPhi[idx];
          const s = this.lSinPhi[idx];
          const sz = this.lilySizes[li];
          const lx = (radial * c - across * s) * sz;
          const ly = height * sz;
          const lz = (radial * s + across * c) * sz;
          const fBase = li * 9;
          wx = this.wOrigins[li * 3] + lx * this.wFrames[fBase] + ly * this.wFrames[fBase + 3] + lz * this.wFrames[fBase + 6];
          wy = this.wOrigins[li * 3 + 1] + lx * this.wFrames[fBase + 1] + ly * this.wFrames[fBase + 4] + lz * this.wFrames[fBase + 7];
          wz = this.wOrigins[li * 3 + 2] + lx * this.wFrames[fBase + 2] + ly * this.wFrames[fBase + 5] + lz * this.wFrames[fBase + 8];
          const i3 = idx * 3;
          colR = this.lCol[i3];
          colG = this.lCol[i3 + 1];
          colB = this.lCol[i3 + 2];
        }

        const depth = CAMERA_DISTANCE - wz;
        if (depth <= 0.5) continue;
        const scale = focalZoom / depth;
        const tx = cxScreen + scale * (wx - panX);
        const ty = cyScreen - scale * (wy - panY);

        const ease = p * p * (3 - 2 * p);
        const arc = Math.sin(Math.PI * p);
        const dx = (this.dLaunchX[di] * (1 - ease) + tx * ease + this.dDriftX[di] * arc) | 0;
        const dy = (this.dLaunchY[di] * (1 - ease) + ty * ease + this.dDriftY[di] * arc) | 0;

        if (dx < 0 || dy < 0 || dx >= maxX || dy >= maxY) continue;

        const peak = Math.max(colR, colG, colB, 1);
        const boost = peak < 185 ? 185 / peak : 1;
        const omP = 1 - p;
        const dustMix = 0.85 * omP * Math.sqrt(omP);
        const fr = Math.min(255, (colR * boost * (1 - dustMix) + DUST_R * dustMix) | 0);
        const fg = Math.min(255, (colG * boost * (1 - dustMix) + DUST_G * dustMix) | 0);
        const fb = Math.min(255, (colB * boost * (1 - dustMix) + DUST_B * dustMix) | 0);
        const packed = (255 << 24) | (fb << 16) | (fg << 8) | fr;

        for (let py = 0; py < dot; py += 1) {
          const rowStart = (dy + py) * imgW + dx;
          for (let px = 0; px < dot; px += 1) {
            pixels[rowStart + px] = packed;
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);

    return {
      angleDeg: ((yaw * 180) / Math.PI) % 360,
      bloomPct: bloomSum / Math.max(1, this.lilyCount),
      letters,
    };
  }
}
