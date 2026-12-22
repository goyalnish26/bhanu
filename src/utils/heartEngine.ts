/**
 * Ultra-fast 60fps ASCII Neon Ribbon Heart Engine
 * Web Canvas port of the procedural smoke, rising light fibers, spline ribbons,
 * floating shards, twinkling star flares, and bloom renderer.
 */

const TAU = Math.PI * 2;

export const HEART_INTRO_SECONDS = 4.0;
export const HEART_LOOP_SECONDS = 11.0;
export const HEART_FULL_SECONDS = HEART_INTRO_SECONDS + HEART_LOOP_SECONDS; // 15.0s

const SEED = 7;
const FRAME_WIDTH = 1040.0;
const CAMERA_CENTER_X = 460.0;
const CAMERA_CENTER_Y = 470.0;

type Pt2 = readonly [number, number];
type StrokeSpec = readonly [ReadonlyArray<Pt2>, number, number, readonly [number, number]];

const OUTLINE: readonly [ReadonlyArray<Pt2>, ReadonlyArray<Pt2>] = [
  [
    [400, 684], [352, 612], [292, 545], [232, 480], [178, 408], [142, 330], [136, 250],
    [166, 176], [228, 122], [304, 98], [378, 108], [434, 152], [462, 220], [472, 300],
  ],
  [
    [436, 676], [462, 618], [530, 554], [612, 492], [690, 424], [748, 345], [768, 262],
    [746, 188], [690, 142], [618, 130], [548, 152], [500, 198], [478, 250], [472, 300],
  ],
];

const OUTLINE_WIDTH = 24;
const OUTLINE_LIGHT = 0.95;
const FILL_LIGHT = 0.2;
const FILL_TIMES: readonly [number, number] = [1.8, 3.6];

const STROKES: ReadonlyArray<StrokeSpec> = [
  [[[420, 690], [375, 680], [343, 630], [358, 588], [405, 552], [475, 525], [555, 500], [630, 462], [680, 415], [694, 365]], 26, 1.0, [0.75, 1.75]],
  [[[510, 520], [570, 506], [630, 476], [674, 428], [694, 370]], 46, 1.15, [1.25, 1.85]],
  [[[690, 385], [650, 375], [588, 392], [540, 432], [522, 478], [540, 508], [590, 500], [650, 460]], 9, 0.8, [1.45, 2.15]],
  [[[350, 560], [370, 505], [430, 470], [520, 445], [610, 410], [700, 392], [778, 345]], 26, 0.55, [0.85, 1.9]],
  [[[606, 342], [600, 368], [650, 382], [710, 362], [760, 310], [780, 260], [765, 225], [735, 220]], 40, 0.85, [1.7, 2.4]],
  [[[640, 375], [700, 345], [728, 285], [715, 215], [670, 182], [620, 183], [570, 215], [550, 255], [565, 285], [585, 290]], 24, 1.0, [1.8, 2.8]],
  [[[700, 350], [695, 290], [680, 230], [640, 190], [580, 185], [510, 200], [470, 235], [455, 270]], 32, 0.7, [1.85, 2.85]],
  [[[745, 250], [720, 185], [670, 140], [610, 132], [550, 155], [500, 200], [478, 250], [490, 305], [520, 335]], 28, 0.5, [1.95, 3.0]],
  [[[658, 262], [630, 305], [590, 328], [558, 328]], 22, 0.55, [2.4, 2.95]],
  [[[352, 560], [340, 490], [310, 420], [255, 365], [195, 330], [152, 285], [160, 240], [200, 205], [250, 175]], 46, 1.1, [0.8, 1.8]],
  [[[350, 600], [300, 540], [255, 480], [240, 430], [180, 390], [145, 320], [145, 265], [175, 220], [235, 185]], 22, 0.8, [0.75, 1.75]],
  [[[320, 480], [270, 430], [200, 395], [155, 340], [145, 280]], 14, 1.0, [1.1, 1.65]],
  [[[345, 590], [290, 545], [262, 500], [245, 440]], 26, 0.45, [0.8, 1.3]],
  [[[450, 262], [435, 205], [400, 155], [350, 128], [300, 130], [265, 165], [258, 205], [280, 242], [318, 258], [348, 245], [350, 222], [333, 203], [314, 210], [318, 232], [335, 232]], 36, 1.0, [2.0, 3.15]],
  [[[290, 215], [305, 185], [335, 178], [358, 190], [362, 205]], 13, 1.3, [2.75, 3.15]],
  [[[180, 192], [215, 160], [280, 125], [340, 92], [400, 78], [445, 100], [466, 145], [468, 200], [455, 255], [465, 310], [478, 340]], 30, 0.62, [1.6, 2.8]],
  [[[375, 98], [418, 108], [440, 145], [450, 200], [452, 250], [455, 300]], 44, 0.85, [2.1, 2.8]],
  [[[240, 180], [300, 140], [370, 130], [420, 160], [445, 230]], 22, 0.6, [1.75, 2.5]],
  [[[456, 250], [454, 305], [432, 345], [402, 356], [384, 332], [388, 300], [410, 283], [428, 290]], 14, 0.95, [2.6, 3.2]],
  [[[380, 255], [420, 262], [455, 262]], 24, 0.35, [2.6, 3.0]],
  [[[470, 562], [445, 583], [412, 575]], 11, 0.7, [1.0, 1.4]],
  [[[400, 688], [436, 680], [450, 645], [438, 608], [412, 594], [392, 608], [394, 632], [412, 638], [420, 622]], 15, 1.15, [0.75, 1.55]],
  [[[392, 672], [362, 620], [372, 565], [415, 520]], 32, 0.6, [0.7, 1.2]],
  [OUTLINE[0], OUTLINE_WIDTH, OUTLINE_LIGHT, [0.7, 2.6]],
  [OUTLINE[1], OUTLINE_WIDTH, OUTLINE_LIGHT, [0.7, 2.6]],
];

const RIBBON_LIGHT = 1.15;
const RIBBON_WIDTH = 1.24;
const HAIR_LIGHT = 0.95;
const HAIRS = 6;
const HAIR_SPREAD = 1.15;
const TWIST = 0.95;
const TWIST_SLIM = 0.42;
const WAVER = 3.2;
const OPEN_SECONDS = 0.9;
const FLOW_WAVES = 1.4;
const FLOW_TURNS = 3;
const FLOW_SHARE = 0.75;
const HEAD_LIGHT = 3.2;
const HEAD_LENGTH = 0.1;
const PULSE_TIMES: ReadonlyArray<readonly [number, number]> = [
  [5.6, 7.8],
  [11.0, 13.2],
];
const PULSE_LIGHT = 1.1;

const FIBERS = 46;
const FIBER_SPREAD = 120;
const FIBER_LIGHT = 0.55;
const FIBER_ROOT_X = 420.0;
const FIBER_ROOT_Y = 1080.0;
const FIBER_TIMES: readonly [readonly [number, number], readonly [number, number]] = [
  [0.0, 0.35],
  [0.55, 0.85],
];

const SHARDS = 34;
const SHARD_SIZE: readonly [number, number] = [5.0, 11.0];
const SHARD_LIGHT = 1.0;

const SPARKLES = 56;
const SPARKLE_LIGHT = 2.0;
const SPARKLE_SIZE: readonly [number, number] = [9.0, 24.0];
const SPARKLE_TIMES: readonly [number, number] = [2.9, 3.7];

const SMOKE_TIMES: readonly [number, number, number] = [0.3, 1.4, 1.2];
const SMOKE_LIGHT = 1.05;
const SMOKE_LINES: readonly [number, number] = [3, 7];
const SMOKE_VEIL = 0.48;
const SMOKE_EDGE = 0.34;
const SMOKE_WISP = 0.5;
const SMOKE_HAZE = 0.06;
const SMOKE_COVER: readonly [number, number] = [0.18, 0.62];
const SMOKE_REACH = 0.115;
const HALO_LIGHT = 0.55;

const LIGHT_STEPS = [0.0, 0.2, 0.55, 1.05, 1.8, 3.0] as const;
const LIGHT_COLORS = [
  [0, 0, 0],
  [104, 10, 52],
  [214, 28, 116],
  [250, 92, 172],
  [255, 178, 222],
  [255, 240, 250],
] as const;

const SMOKE_ROSE = [206 / 255, 74 / 255, 136 / 255] as const;
const SMOKE_WINE = [150 / 255, 34 / 255, 70 / 255] as const;
const SMOKE_CREST = [255 / 255, 176 / 255, 214 / 255] as const;
const HALO_COLOR = [150 / 255, 22 / 255, 70 / 255] as const;
const SPARKLE_COLOR = [255 / 255, 240 / 255, 250 / 255] as const;

const CELL_FILL = 0.42;
const BRIGHTNESS = 1.22;
const GLOW_TINT = 0.34;
const GLOW_BREATH = 0.3;
const DARKEST_LETTER = 0.025;
const BLOOM_TINT = [0.92, 0.5, 1.0] as const;

const NONE_M = 0;
const SMOKE_M = 1;
const FIBER_M = 2;
const RIBBON_M = 3;
const SPARK_M = 4;

const WORDS: Record<number, string> = {
  [SMOKE_M]: 'smoke',
  [FIBER_M]: 'light',
  [RIBBON_M]: 'love',
  [SPARK_M]: '*+·',
};
const EDGE_CHARS = "/\\|_-=()[]<>^v~'`\",.:;+*LJTYV7rjilcoxzbdpq";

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

function smoothstep(lo: number, hi: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
}

function splineSample(points: ReadonlyArray<Pt2>, t: number): [number, number] {
  const n = points.length;
  const p = Math.max(0, Math.min(1, t)) * (n - 1);
  const idx = Math.min(n - 2, Math.floor(p));
  const f = p - idx;

  const getPt = (k: number): Pt2 => {
    if (k < 0) return [2 * points[0][0] - points[1][0], 2 * points[0][1] - points[1][1]];
    if (k >= n) return [2 * points[n - 1][0] - points[n - 2][0], 2 * points[n - 1][1] - points[n - 2][1]];
    return points[k];
  };

  const a = getPt(idx - 1);
  const b = getPt(idx);
  const c = getPt(idx + 1);
  const d = getPt(idx + 2);
  const f2 = f * f;
  const f3 = f2 * f;

  return [
    0.5 * (2 * b[0] + (c[0] - a[0]) * f + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * f2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * f3),
    0.5 * (2 * b[1] + (c[1] - a[1]) * f + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * f2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * f3),
  ];
}

function evenPath(points: ReadonlyArray<Pt2>, step: number): Array<[number, number]> {
  const fineCount = 320;
  const fineX = new Float32Array(fineCount);
  const fineY = new Float32Array(fineCount);
  for (let i = 0; i < fineCount; i += 1) {
    const [x, y] = splineSample(points, i / (fineCount - 1));
    fineX[i] = x;
    fineY[i] = y;
  }
  for (let pass = 0; pass < 10; pass += 1) {
    for (let i = 1; i < fineCount - 1; i += 1) {
      fineX[i] = 0.25 * fineX[i - 1] + 0.5 * fineX[i] + 0.25 * fineX[i + 1];
      fineY[i] = 0.25 * fineY[i - 1] + 0.5 * fineY[i] + 0.25 * fineY[i + 1];
    }
  }
  const cum = new Float32Array(fineCount);
  for (let i = 1; i < fineCount; i += 1) {
    cum[i] = cum[i - 1] + Math.hypot(fineX[i] - fineX[i - 1], fineY[i] - fineY[i - 1]);
  }
  const totalLen = cum[fineCount - 1];
  const outCount = Math.max(8, Math.ceil(totalLen / step));
  const out: Array<[number, number]> = [];
  let cursor = 0;
  for (let i = 0; i < outCount; i += 1) {
    const target = (totalLen * i) / (outCount - 1);
    while (cursor < fineCount - 2 && cum[cursor + 1] < target) {
      cursor += 1;
    }
    const seg = Math.max(1e-6, cum[cursor + 1] - cum[cursor]);
    const frac = (target - cum[cursor]) / seg;
    out.push([
      fineX[cursor] + (fineX[cursor + 1] - fineX[cursor]) * frac,
      fineY[cursor] + (fineY[cursor + 1] - fineY[cursor]) * frac,
    ]);
  }
  return out;
}

function pathNormals(path: ReadonlyArray<[number, number]>): Array<[number, number]> {
  const n = path.length;
  const out: Array<[number, number]> = [];
  for (let i = 0; i < n; i += 1) {
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(n - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1e-6;
    out.push([-dy / len, dx / len]);
  }
  return out;
}

function createNoiseTable(seed: number): Float32Array {
  const rng = createRng(seed);
  const t = new Float32Array(64 * 64);
  for (let i = 0; i < t.length; i += 1) {
    t[i] = rng();
  }
  return t;
}

function sampleNoise(table: Float32Array, x: number, y: number): number {
  const col = Math.floor(x);
  const row = Math.floor(y);
  const fx0 = x - col;
  const fy0 = y - row;
  const fx = fx0 * fx0 * (3 - 2 * fx0);
  const fy = fy0 * fy0 * (3 - 2 * fy0);
  const c0 = ((col % 64) + 64) % 64;
  const r0 = ((row % 64) + 64) % 64;
  const c1 = (c0 + 1) & 63;
  const r1 = (r0 + 1) & 63;
  const v00 = table[r0 * 64 + c0];
  const v10 = table[r0 * 64 + c1];
  const v01 = table[r1 * 64 + c0];
  const v11 = table[r1 * 64 + c1];
  return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
}

function sampleFbm(tables: readonly Float32Array[], x: number, y: number): number {
  let sum = 0;
  let norm = 0;
  let amp = 1;
  let freq = 1;
  for (let i = 0; i < tables.length; i += 1) {
    sum += sampleNoise(tables[i], x * freq, y * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function boxBlurScalar(src: Float32Array, dst: Float32Array, rows: number, cols: number, radius: number) {
  const tmp = new Float32Array(rows * cols);
  const w = 2 * radius + 1;
  for (let r = 0; r < rows; r += 1) {
    const off = r * cols;
    let acc = 0;
    for (let k = -radius; k <= radius; k += 1) {
      const ck = k < 0 ? 0 : k >= cols ? cols - 1 : k;
      acc += src[off + ck];
    }
    tmp[off] = acc / w;
    for (let c = 1; c < cols; c += 1) {
      const addC = c + radius < cols ? c + radius : cols - 1;
      const remC = c - radius - 1 >= 0 ? c - radius - 1 : 0;
      acc += src[off + addC] - src[off + remC];
      tmp[off + c] = acc / w;
    }
  }
  for (let c = 0; c < cols; c += 1) {
    let acc = 0;
    for (let k = -radius; k <= radius; k += 1) {
      const rk = k < 0 ? 0 : k >= rows ? rows - 1 : k;
      acc += tmp[rk * cols + c];
    }
    dst[c] = acc / w;
    for (let r = 1; r < rows; r += 1) {
      const addR = r + radius < rows ? r + radius : rows - 1;
      const remR = r - radius - 1 >= 0 ? r - radius - 1 : 0;
      acc += tmp[addR * cols + c] - tmp[remR * cols + c];
      dst[r * cols + c] = acc / w;
    }
  }
}

export interface HeartMetrics {
  heartPct: number;
  glowPct: number;
  letters: number;
}

export class HeartEngine {
  private width = 0;
  private height = 0;
  private cellW = 6;
  private cellH = 9;
  private cols = 0;
  private rows = 0;
  private imgW = 0;
  private imgH = 0;
  private k = 1; // scale from frame space (740) to cell space

  // Precomputed ribbon particles (flat typed arrays)
  private ribCount = 0;
  private ribX!: Float32Array;
  private ribY!: Float32Array;
  private ribSX!: Float32Array;
  private ribSY!: Float32Array;
  private ribOff!: Float32Array;
  private ribWt!: Float32Array;
  private ribShare!: Float32Array;
  private ribDrawn!: Float32Array;
  private ribPhase!: Float32Array;
  private ribTwist!: Float32Array;
  private ribWaver!: Float32Array;

  // Rising fibers
  private fibCount = 0;
  private fibX!: Float32Array;
  private fibY!: Float32Array;
  private fibWt!: Float32Array;
  private fibDrawn!: Float32Array;
  private fibShare!: Float32Array;
  private fibPhase!: Float32Array;

  // Shards
  private shardBaseX!: Float32Array;
  private shardBaseY!: Float32Array;
  private shardStart!: Float32Array;
  private shardPhase!: Float32Array;
  private shardSize!: Float32Array;
  private shardSpin!: Float32Array;

  // Sparkles
  private spkX!: Float32Array;
  private spkY!: Float32Array;
  private spkPhase!: Float32Array;
  private spkRate!: Uint8Array;
  private spkSize!: Float32Array;
  private spkStart!: Float32Array;

  // Precomputed per-cell smoke & aura & fill
  private cellCount = 0;
  private smWide!: Float32Array;
  private smThin!: Float32Array;
  private smDriftX!: Float32Array;
  private smDriftY!: Float32Array;
  private smGateA!: Float32Array;
  private smGateB!: Float32Array;
  private smStrength!: Float32Array;
  private smColR!: Float32Array;
  private smColG!: Float32Array;
  private smColB!: Float32Array;
  private smHalo!: Float32Array;
  private smFill!: Float32Array;
  private smDelay!: Float32Array;

  // Per-frame cell buffers
  private ribGrid = new Float32Array(0);
  private fibGrid = new Float32Array(0);
  private cellR = new Float32Array(0);
  private cellG = new Float32Array(0);
  private cellB = new Float32Array(0);
  private cellMat = new Uint8Array(0);
  private bloomSrcR = new Float32Array(0);
  private bloomSrcG = new Float32Array(0);
  private bloomSrcB = new Float32Array(0);
  private bloomOutR = new Float32Array(0);
  private bloomOutG = new Float32Array(0);
  private bloomOutB = new Float32Array(0);
  private blurTmp = new Float32Array(0);

  // Glyph atlas & pixel buffer
  private uniqueChars: string[] = [];
  private blankIdx = 0;
  private glyphMasks: Uint8Array[] = [];
  private wordCodes: Record<number, Int16Array> = {};
  private edgeCodes = new Int16Array(0);
  private imageData: ImageData | null = null;
  private pixelU32: Uint32Array | null = null;

  constructor() {
    this.buildStaticHeart();
  }

  private buildStaticHeart() {
    const rng = createRng(SEED);
    const refK = 1.0;

    // 1. Ribbons & hairs in frame-space coordinates
    const rX: number[] = [];
    const rY: number[] = [];
    const rSX: number[] = [];
    const rSY: number[] = [];
    const rOff: number[] = [];
    const rWt: number[] = [];
    const rSh: number[] = [];
    const rDr: number[] = [];
    const rPh: number[] = [];
    const rTw: number[] = [];
    const rWv: number[] = [];

    const noiseTable = createNoiseTable(SEED * 31 + 3);
    const sampleStreak = (ax: number, ay: number, sOff: number) =>
      sampleNoise(noiseTable, ax + sOff, ay + sOff);

    for (const [points, rawWidth, light, times] of STROKES) {
      const step = 3.2;
      const width = rawWidth * RIBBON_WIDTH;
      const path = evenPath(points, step);
      const sides = pathNormals(path);
      const count = path.length;
      const twist0 = rng() * TAU;
      const phase0 = rng() * TAU;
      const lean = rng() < 0.5 ? -1 : 1;
      const grain = rng() * 50;
      const cols = Math.max(3, Math.ceil(width / 4.2));
      const area = (step * width) / cols / 18.0;

      for (let iu = 0; iu < count; iu += 1) {
        const u = iu / Math.max(1, count - 1);
        const profile = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.62);
        const [px, py] = path[iu];
        const [sx, sy] = sides[iu];
        const alongLen = (iu * step) / 90;

        for (let iv = 0; iv < cols; iv += 1) {
          const v = -1 + (2 * iv) / Math.max(1, cols - 1);
          const streak = sampleStreak(v * width * 0.16 + grain, alongLen + grain, 0);
          const fine = sampleStreak(v * width * 0.5 + grain, alongLen * 0.56, 17);
          const edge =
            Math.exp(-(((v * lean - 0.9) / 0.1) ** 2)) +
            0.45 * Math.exp(-(((v * lean + 0.93) / 0.08) ** 2));
          let paint =
            0.22 +
            0.95 * streak * streak +
            0.55 * smoothstep(0.55, 0.9, fine) +
            1.1 * edge;
          paint *=
            (0.3 + 0.7 * smoothstep(-1.1, 0.9, v * lean)) *
            smoothstep(0, 0.06, u) *
            smoothstep(1, 0.92, u);

          rX.push(px);
          rY.push(py);
          rSX.push(sx);
          rSY.push(sy);
          rOff.push(v * 0.5 * width * profile);
          rWt.push(RIBBON_LIGHT * light * paint * area);
          rSh.push(u);
          rDr.push(times[0] + (times[1] - times[0]) * u);
          rPh.push(phase0);
          rTw.push(twist0 + TWIST * TAU * u);
          rWv.push(0);
        }
      }

      for (let h = 0; h < HAIRS; h += 1) {
        const spot = (rng() * 2 - 1) * HAIR_SPREAD;
        const freq = 0.4 + rng() * 0.9;
        const hPhase = rng() * TAU;
        let b0 = -0.15 + rng() * 1.3;
        let b1 = -0.15 + rng() * 1.3;
        if (b0 > b1) [b0, b1] = [b1, b0];
        const begin = Math.min(b0, 0.45);
        const end = Math.max(b1, 0.6);
        const strBase = HAIR_LIGHT * light * Math.pow(0.25 + rng() * 0.75, 1.5) * 0.45;
        const wav = 0.4 + rng() * 0.6;

        for (let iu = 0; iu < count; iu += 2) {
          const u = iu / Math.max(1, count - 1);
          const profile = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.62);
          const wander = 0.32 * Math.sin(TAU * freq * u + hPhase);
          const fade = smoothstep(begin, begin + 0.15, u) * smoothstep(end, end - 0.15, u);
          if (fade <= 0.01) continue;
          const [px, py] = path[iu];
          const [sx, sy] = sides[iu];
          const hairOff = (0.5 * width + 5) * (spot + wander) * (0.25 + 0.75 * profile);
          rX.push(px);
          rY.push(py);
          rSX.push(sx);
          rSY.push(sy);
          rOff.push(hairOff);
          rWt.push(strBase * fade);
          rSh.push(u);
          rDr.push(times[0] + (times[1] - times[0]) * u);
          rPh.push(phase0 + spot);
          rTw.push(twist0 + TWIST * TAU * u);
          rWv.push(wav);
        }
      }
    }

    this.ribCount = rX.length;
    this.ribX = new Float32Array(rX);
    this.ribY = new Float32Array(rY);
    this.ribSX = new Float32Array(rSX);
    this.ribSY = new Float32Array(rSY);
    this.ribOff = new Float32Array(rOff);
    this.ribWt = new Float32Array(rWt);
    this.ribShare = new Float32Array(rSh);
    this.ribDrawn = new Float32Array(rDr);
    this.ribPhase = new Float32Array(rPh);
    this.ribTwist = new Float32Array(rTw);
    this.ribWaver = new Float32Array(rWv);

    // 2. Fibers
    const rngFib = createRng(SEED * 17 + 2);
    const baseEnds: Array<[number, number]> = [];
    for (const idx of [0, 9, 10, 22]) {
      const ep = evenPath(STROKES[idx][0], 9.0);
      for (let i = 0; i < Math.min(14, ep.length); i += 1) {
        baseEnds.push(ep[i]);
      }
    }
    const pickedEnds: Array<[number, number]> = [];
    for (let i = 0; i < FIBERS; i += 1) {
      pickedEnds.push(baseEnds[Math.floor(rngFib() * baseEnds.length)]);
    }
    pickedEnds.sort((a, b) => a[0] - b[0]);
    let meanX = 0;
    let meanY = 0;
    for (const e of pickedEnds) {
      meanX += e[0];
      meanY += e[1];
    }
    meanX /= pickedEnds.length;
    meanY /= pickedEnds.length;

    const fX: number[] = [];
    const fY: number[] = [];
    const fWt: number[] = [];
    const fDr: number[] = [];
    const fSh: number[] = [];
    const fPh: number[] = [];

    for (let num = 0; num < FIBERS; num += 1) {
      const end = pickedEnds[num];
      const lean = (2 * (num + 0.5)) / FIBERS - 1;
      const rootX = FIBER_ROOT_X + FIBER_SPREAD * lean;
      const rootY = FIBER_ROOT_Y + rngFib() * 40;
      const waistX = meanX + 30 * lean;
      const waistY = meanY;
      const ctrlPts: Pt2[] = [
        [rootX, rootY],
        [
          rootX + 0.36 * (waistX - rootX) + 30 * lean + randNormal(rngFib) * 7,
          rootY + 0.36 * (waistY - rootY),
        ],
        [
          rootX + 0.7 * (waistX - rootX) + randNormal(rngFib) * 6,
          rootY + 0.7 * (waistY - rootY),
        ],
        [
          end[0] + 0.12 * (rootX - end[0]) * 0.3,
          end[1] + 0.12 * (rootY - end[1]),
        ],
        end,
      ];
      const path = evenPath(ctrlPts, 3.2 / refK);
      const start = FIBER_TIMES[0][0] + rngFib() * (FIBER_TIMES[0][1] - FIBER_TIMES[0][0]);
      const length = FIBER_TIMES[1][0] + rngFib() * (FIBER_TIMES[1][1] - FIBER_TIMES[1][0]);
      const strength = FIBER_LIGHT * Math.pow(0.2 + rngFib() * 0.8, 1.5) * 0.75;
      const fPhase = rngFib();
      for (let i = 0; i < path.length; i += 1) {
        const u = i / Math.max(1, path.length - 1);
        fX.push(path[i][0]);
        fY.push(path[i][1]);
        fWt.push(strength * smoothstep(0.0, 0.35, u));
        fDr.push(start + length * u);
        fSh.push(u);
        fPh.push(fPhase);
      }
    }

    this.fibCount = fX.length;
    this.fibX = new Float32Array(fX);
    this.fibY = new Float32Array(fY);
    this.fibWt = new Float32Array(fWt);
    this.fibDrawn = new Float32Array(fDr);
    this.fibShare = new Float32Array(fSh);
    this.fibPhase = new Float32Array(fPh);

    // 3. Sparkles & Shards
    const rngSpk = createRng(SEED * 29 + 5);
    const allPts: Array<[number, number]> = [];
    const allTimes: number[] = [];
    for (const [pts, , , times] of STROKES) {
      const ep = evenPath(pts, 6.0);
      for (let i = 0; i < ep.length; i += 1) {
        allPts.push(ep[i]);
        allTimes.push(times[0] + ((times[1] - times[0]) * i) / Math.max(1, ep.length - 1));
      }
    }

    this.spkX = new Float32Array(SPARKLES);
    this.spkY = new Float32Array(SPARKLES);
    this.spkPhase = new Float32Array(SPARKLES);
    this.spkRate = new Uint8Array(SPARKLES);
    this.spkSize = new Float32Array(SPARKLES);
    this.spkStart = new Float32Array(SPARKLES);

    for (let i = 0; i < SPARKLES; i += 1) {
      const idx = Math.floor(rngSpk() * allPts.length);
      const spread = rngSpk() < 0.6 ? 7 : 42;
      this.spkX[i] = allPts[idx][0] + randNormal(rngSpk) * spread;
      this.spkY[i] = allPts[idx][1] + randNormal(rngSpk) * spread;
      this.spkPhase[i] = rngSpk();
      this.spkRate[i] = 3 + Math.floor(rngSpk() * 4);
      this.spkSize[i] = SPARKLE_SIZE[0] + rngSpk() * (SPARKLE_SIZE[1] - SPARKLE_SIZE[0]);
      this.spkStart[i] = SPARKLE_TIMES[0] + rngSpk() * (SPARKLE_TIMES[1] - SPARKLE_TIMES[0]);
    }

    this.shardBaseX = new Float32Array(SHARDS);
    this.shardBaseY = new Float32Array(SHARDS);
    this.shardStart = new Float32Array(SHARDS);
    this.shardPhase = new Float32Array(SHARDS);
    this.shardSize = new Float32Array(SHARDS);
    this.shardSpin = new Float32Array(SHARDS);

    for (let i = 0; i < SHARDS; i += 1) {
      const idx = Math.floor(rngSpk() * allPts.length);
      this.shardBaseX[i] = allPts[idx][0] + randNormal(rngSpk) * 34;
      this.shardBaseY[i] = allPts[idx][1] + randNormal(rngSpk) * 34;
      this.shardStart[i] = allTimes[idx] + 0.3;
      this.shardPhase[i] = rngSpk() * TAU;
      this.shardSize[i] = SHARD_SIZE[0] + rngSpk() * (SHARD_SIZE[1] - SHARD_SIZE[0]);
      this.shardSpin[i] = rngSpk() < 0.5 ? -1 : 1;
    }
  }

  public resize(
    cssWidth: number,
    cssHeight: number,
    ctx: CanvasRenderingContext2D,
  ): { renderW: number; renderH: number } {
    const scaleDown = Math.min(1, 960 / Math.max(cssWidth, cssHeight, 1));
    this.width = Math.max(240, Math.round(cssWidth * scaleDown));
    this.height = Math.max(240, Math.round(cssHeight * scaleDown));

    const fontPx = Math.max(7, Math.round(Math.min(this.width, this.height) * 0.0102));
    const font = `700 ${fontPx}px ui-monospace, "Cascadia Mono", Consolas, "JetBrains Mono", monospace`;
    ctx.font = font;
    this.cellW = Math.max(5, Math.ceil(ctx.measureText('0').width));
    this.cellH = Math.max(8, Math.round(fontPx * 1.05));
    this.cols = Math.ceil(this.width / this.cellW);
    this.rows = Math.ceil(this.height / this.cellH);
    this.imgW = this.cols * this.cellW;
    this.imgH = this.rows * this.cellH;
    this.cellCount = this.rows * this.cols;

    const minExtent = Math.min(this.cols * this.cellW, this.rows * this.cellH * 1.05);
    this.k = minExtent / FRAME_WIDTH;

    this.ribGrid = new Float32Array(this.cellCount);
    this.fibGrid = new Float32Array(this.cellCount);
    this.cellR = new Float32Array(this.cellCount);
    this.cellG = new Float32Array(this.cellCount);
    this.cellB = new Float32Array(this.cellCount);
    this.cellMat = new Uint8Array(this.cellCount);
    this.bloomSrcR = new Float32Array(this.cellCount);
    this.bloomSrcG = new Float32Array(this.cellCount);
    this.bloomSrcB = new Float32Array(this.cellCount);
    this.bloomOutR = new Float32Array(this.cellCount);
    this.bloomOutG = new Float32Array(this.cellCount);
    this.bloomOutB = new Float32Array(this.cellCount);
    this.blurTmp = new Float32Array(this.cellCount);

    this.imageData = ctx.createImageData(this.imgW, this.imgH);
    this.pixelU32 = new Uint32Array(this.imageData.data.buffer);

    this.buildGlyphAtlas(font);
    this.buildSmokeField();

    return { renderW: this.imgW, renderH: this.imgH };
  }

  private buildGlyphAtlas(font: string) {
    const charSet = new Set<string>([' ']);
    for (const word of Object.values(WORDS)) {
      for (const ch of word) charSet.add(ch);
    }
    for (const ch of EDGE_CHARS) charSet.add(ch);

    this.uniqueChars = Array.from(charSet).sort();
    this.blankIdx = this.uniqueChars.indexOf(' ');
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

    this.wordCodes = {};
    for (const [mStr, word] of Object.entries(WORDS)) {
      const m = Number(mStr);
      const arr = new Int16Array(word.length);
      for (let i = 0; i < word.length; i += 1) {
        arr[i] = this.uniqueChars.indexOf(word[i]);
      }
      this.wordCodes[m] = arr;
    }

    const edgeArr: number[] = [];
    for (const ch of EDGE_CHARS) {
      const code = this.uniqueChars.indexOf(ch);
      if (code >= 0) edgeArr.push(code);
    }
    this.edgeCodes = new Int16Array(edgeArr);
  }

  private buildSmokeField() {
    const n = this.cellCount;
    this.smWide = new Float32Array(n);
    this.smThin = new Float32Array(n);
    this.smDriftX = new Float32Array(n);
    this.smDriftY = new Float32Array(n);
    this.smGateA = new Float32Array(n);
    this.smGateB = new Float32Array(n);
    this.smStrength = new Float32Array(n);
    this.smColR = new Float32Array(n);
    this.smColG = new Float32Array(n);
    this.smColB = new Float32Array(n);
    this.smHalo = new Float32Array(n);
    this.smFill = new Float32Array(n);
    this.smDelay = new Float32Array(n);

    const t21 = [21, 22, 23, 24].map(createNoiseTable);
    const t23 = [23, 24, 25, 26].map(createNoiseTable);
    const t25 = [25, 26, 27, 28, 29].map(createNoiseTable);
    const t29 = [29, 30, 31, 32].map(createNoiseTable);
    const t31 = [31, 32, 33].map(createNoiseTable);
    const t37 = [37, 38, 39].map(createNoiseTable);
    const t41 = [41, 42, 43, 44].map(createNoiseTable);
    const t43 = [43, 44, 45].map(createNoiseTable);
    const t45 = [45, 46, 47].map(createNoiseTable);
    const t47 = [47, 48, 49].map(createNoiseTable);

    // Aura points in normalized space
    const auraPts: Array<[number, number]> = [];
    for (const [pts] of STROKES) {
      const ep = evenPath(pts, 12.0);
      for (const p of ep) {
        auraPts.push([
          (p[0] - CAMERA_CENTER_X) / FRAME_WIDTH + 0.5,
          (p[1] - CAMERA_CENTER_Y) / FRAME_WIDTH + 0.5,
        ]);
      }
    }

    // Border polygon for heart interior fill
    const border0 = evenPath(OUTLINE[0], 10.0);
    const border1 = evenPath(OUTLINE[1], 10.0).reverse();
    const border = [...border0, ...border1].map(
      (p) =>
        [
          (p[0] - CAMERA_CENTER_X) / FRAME_WIDTH + 0.5,
          (p[1] - CAMERA_CENTER_Y) / FRAME_WIDTH + 0.5,
        ] as [number, number],
    );

    const inv2Reach2 = 1 / (2 * SMOKE_REACH * SMOKE_REACH);
    const auraRaw = new Float32Array(n);
    const insideRaw = new Float32Array(n);
    const halfW = this.imgW / 2;
    const halfH = this.imgH / 2;
    const normSpan = this.k * FRAME_WIDTH;

    for (let r = 0; r < this.rows; r += 1) {
      const py = (r + 0.5) * this.cellH;
      const ny = (py - halfH) / normSpan + 0.5;
      for (let c = 0; c < this.cols; c += 1) {
        const px = (c + 0.5) * this.cellW;
        const nx = (px - halfW) / normSpan + 0.5;
        const idx = r * this.cols + c;

        const first = sampleFbm(t21, nx * 1.6, ny * 1.6);
        const second = sampleFbm(t23, nx * 1.6 + 5.2, ny * 1.6 + 1.3);
        this.smWide[idx] = sampleFbm(t25, nx * 1.8 + 1.4 * first, ny * 0.9 + 1.2 * second);
        this.smThin[idx] = sampleFbm(t29, nx * 2.4 + 1.6 * second, ny * 0.8 - 0.8 * first);
        this.smDriftX[idx] = sampleFbm(t31, nx * 2.0, ny * 2.0) - 0.5;
        this.smDriftY[idx] = sampleFbm(t37, nx * 2.0 + 3.3, ny * 2.0) - 0.5;
        this.smGateA[idx] = sampleFbm(t45, nx * 3.0 + 2.0 * second, ny * 2.4);
        this.smGateB[idx] = sampleFbm(t47, nx * 3.6, ny * 3.0 + 2.0 * first);

        const cover = smoothstep(
          SMOKE_COVER[0],
          SMOKE_COVER[1],
          sampleFbm(t41, nx * 1.1 + 0.6 * first, ny * 0.9),
        );
        this.smStrength[idx] = SMOKE_LIGHT * cover;

        const tint = smoothstep(0.35, 0.65, sampleFbm(t43, nx * 2.0 + 9.0, ny * 2.0));
        this.smColR[idx] = SMOKE_WINE[0] + (SMOKE_ROSE[0] - SMOKE_WINE[0]) * tint;
        this.smColG[idx] = SMOKE_WINE[1] + (SMOKE_ROSE[1] - SMOKE_WINE[1]) * tint;
        this.smColB[idx] = SMOKE_WINE[2] + (SMOKE_ROSE[2] - SMOKE_WINE[2]) * tint;
        this.smDelay[idx] = SMOKE_TIMES[1] * Math.max(0, Math.min(1, 1.3 - ny));

        let auraAcc = 0;
        for (let ai = 0; ai < auraPts.length; ai += 1) {
          const dx = nx - auraPts[ai][0];
          const dy = ny - auraPts[ai][1];
          const d2 = dx * dx + dy * dy;
          if (d2 < 0.25) {
            auraAcc += Math.exp(-d2 * inv2Reach2);
          }
        }
        auraRaw[idx] = auraAcc;

        let inside = false;
        for (let i = 0, j = border.length - 1; i < border.length; j = i++) {
          const yi = border[i][1];
          const yj = border[j][1];
          if ((yi > ny) !== (yj > ny)) {
            const xCross = border[j][0] + ((border[i][0] - border[j][0]) * (ny - yj)) / (yi - yj);
            if (nx < xCross) inside = !inside;
          }
        }
        insideRaw[idx] = inside ? 1 : 0;
      }
    }

    // Normalize aura by 97th percentile
    const sorted = Float32Array.from(auraRaw).sort();
    const q97 = Math.max(1e-5, sorted[Math.floor(sorted.length * 0.97)]);
    for (let i = 0; i < n; i += 1) {
      const a = Math.min(1, Math.max(0, auraRaw[i] / q97));
      this.smStrength[i] *= Math.pow(a, 0.7);
      this.smHalo[i] = HALO_LIGHT * a;
    }

    // Soft-blur interior heart fill
    boxBlurScalar(insideRaw, this.smFill, this.rows, this.cols, 2);
    boxBlurScalar(this.smFill, this.blurTmp, this.rows, this.cols, 2);
    boxBlurScalar(this.blurTmp, this.smFill, this.rows, this.cols, 2);
  }

  public renderFrame(ctx: CanvasRenderingContext2D, secondsRaw: number): HeartMetrics {
    const imageData = this.imageData;
    const pixels = this.pixelU32;
    if (!imageData || !pixels) {
      return { heartPct: 0, glowPct: 0, letters: 0 };
    }

    const turn = ((((secondsRaw - HEART_INTRO_SECONDS) / HEART_LOOP_SECONDS) % 1) + 1) % 1;
    const seconds =
      secondsRaw > HEART_INTRO_SECONDS
        ? HEART_INTRO_SECONDS + turn * HEART_LOOP_SECONDS
        : secondsRaw;

    const cols = this.cols;
    const rows = this.rows;
    const cellW = this.cellW;
    const cellH = this.cellH;
    const k = this.k;
    const halfW = this.imgW * 0.5;
    const halfH = this.imgH * 0.5;

    this.ribGrid.fill(0);
    this.fibGrid.fill(0);

    const splat = (grid: Float32Array, fx: number, fy: number, wt: number) => {
      if (wt <= 0.002) return;
      const cx = (fx - CAMERA_CENTER_X) * k + halfW;
      const cy = (fy - CAMERA_CENTER_Y) * k + halfH;
      const gc = cx / cellW - 0.5;
      const gr = cy / cellH - 0.5;
      const c0 = Math.floor(gc);
      const r0 = Math.floor(gr);
      if (c0 < -1 || c0 >= cols || r0 < -1 || r0 >= rows) return;
      const fxCell = gc - c0;
      const fyCell = gr - r0;
      const w00 = (1 - fxCell) * (1 - fyCell);
      const w10 = fxCell * (1 - fyCell);
      const w01 = (1 - fxCell) * fyCell;
      const w11 = fxCell * fyCell;

      if (r0 >= 0 && r0 < rows) {
        const ro = r0 * cols;
        if (c0 >= 0 && c0 < cols) grid[ro + c0] += wt * w00;
        if (c0 + 1 >= 0 && c0 + 1 < cols) grid[ro + c0 + 1] += wt * w10;
      }
      if (r0 + 1 >= 0 && r0 + 1 < rows) {
        const ro1 = (r0 + 1) * cols;
        if (c0 >= 0 && c0 < cols) grid[ro1 + c0] += wt * w01;
        if (c0 + 1 >= 0 && c0 + 1 < cols) grid[ro1 + c0 + 1] += wt * w11;
      }
    };

    // 1. Spline ribbons & wispy hairs
    const swing = TAU * turn;
    const isIntro = seconds < HEART_INTRO_SECONDS;

    // Pulse wave fronts
    let pulse0Front = -99;
    let pulse1Front = -99;
    if (seconds > PULSE_TIMES[0][0] - 0.5 && seconds < PULSE_TIMES[0][1] + 0.5) {
      pulse0Front = 0.4 + (3.1 * (seconds - PULSE_TIMES[0][0])) / (PULSE_TIMES[0][1] - PULSE_TIMES[0][0]);
    }
    if (seconds > PULSE_TIMES[1][0] - 0.5 && seconds < PULSE_TIMES[1][1] + 0.5) {
      pulse1Front = 0.4 + (3.1 * (seconds - PULSE_TIMES[1][0])) / (PULSE_TIMES[1][1] - PULSE_TIMES[1][0]);
    }

    for (let i = 0; i < this.ribCount; i += 1) {
      const drawn = this.ribDrawn[i];
      const age = seconds - drawn;
      if (isIntro && age <= 0) continue;

      const share = this.ribShare[i];
      const phase = this.ribPhase[i];
      const slim =
        TWIST_SLIM +
        (1 - TWIST_SLIM) * Math.abs(Math.cos(0.5 * this.ribTwist[i] + 0.55 * Math.sin(swing + phase)));
      const opened = isIntro ? 0.1 + 0.9 * smoothstep(0, OPEN_SECONDS, age) : 1.0;
      const waver =
        WAVER * (0.35 + this.ribWaver[i]) * Math.sin(TAU * 1.1 * share + phase - swing);
      const off = this.ribOff[i] * slim * opened + waver;

      const cosFlow = 0.5 + 0.5 * Math.cos(TAU * (FLOW_WAVES * share - FLOW_TURNS * turn) + phase);
      let light = 1 - FLOW_SHARE * 0.5 + FLOW_SHARE * 1.3 * cosFlow * cosFlow * cosFlow;
      if (isIntro) {
        light = light * (0.55 + 0.45 * opened) + HEAD_LIGHT * Math.exp(-age / HEAD_LENGTH);
      }
      if (pulse0Front > -90) {
        const dp = (drawn - pulse0Front) / 0.16;
        light += PULSE_LIGHT * Math.exp(-(dp * dp));
      }
      if (pulse1Front > -90) {
        const dp = (drawn - pulse1Front) / 0.16;
        light += PULSE_LIGHT * Math.exp(-(dp * dp));
      }

      splat(
        this.ribGrid,
        this.ribX[i] + this.ribSX[i] * off,
        this.ribY[i] + this.ribSY[i] * off,
        this.ribWt[i] * light,
      );
    }

    // 2. Floating crystal shards
    for (let i = 0; i < SHARDS; i += 1) {
      const age = smoothstep(0, 0.5, seconds - this.shardStart[i]);
      if (age <= 0.01) continue;
      const sp = TAU * turn + this.shardPhase[i];
      const cx = this.shardBaseX[i] + 9 * Math.sin(sp);
      const cy = this.shardBaseY[i] + 12 * Math.cos(sp);
      const ang = this.shardSpin[i] * TAU * turn + this.shardPhase[i];
      const sz = this.shardSize[i] * age * 1.3;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const shimmer = 0.5 + 0.5 * Math.sin(3 * TAU * turn + 2 * this.shardPhase[i]);
      const wt = SHARD_LIGHT * (0.55 + 0.75 * shimmer * shimmer) * 0.85 * age;
      // 3 triangle vertices + center
      splat(this.ribGrid, cx, cy, wt * 0.7);
      splat(this.ribGrid, cx + sz * ca, cy + sz * sa, wt * 0.5);
      splat(this.ribGrid, cx - sz * 0.6 * sa, cy + sz * 0.6 * ca, wt * 0.5);
    }

    // 3. Rising light fibers
    const calm = 1 - 0.55 * smoothstep(1.5, 3.2, seconds);
    for (let i = 0; i < this.fibCount; i += 1) {
      const age = seconds - this.fibDrawn[i];
      if (age <= 0) continue;
      const share = this.fibShare[i];
      const phase = this.fibPhase[i];
      const cosR = 0.5 + 0.5 * Math.cos(TAU * (1.5 * share - 4 * turn + phase));
      const c2 = cosR * cosR;
      const rise = c2 * c2 * c2;
      const light = calm * (0.55 + 1.5 * rise) + 3.0 * Math.exp(-age / 0.07);
      const sway = 5.0 * Math.sin(TAU * (share - turn + phase)) * share * (1 - share) * 4;
      splat(this.fibGrid, this.fibX[i] + sway, this.fibY[i], this.fibWt[i] * light);
    }

    // 4. Smoke + Halo + Heart Fill + Color Ramp
    const smokePhase = TAU * turn;
    const cosP = Math.cos(smokePhase);
    const sinP = Math.sin(smokePhase);
    const haloFade = smoothstep(0.6, 3.2, seconds);
    const fillFade = smoothstep(FILL_TIMES[0], FILL_TIMES[1], seconds);

    const interpColor = (v: number): [number, number, number] => {
      if (v <= 0) return [0, 0, 0];
      const last = LIGHT_STEPS.length - 1;
      if (v >= LIGHT_STEPS[last]) {
        return [
          LIGHT_COLORS[last][0] / 255,
          LIGHT_COLORS[last][1] / 255,
          LIGHT_COLORS[last][2] / 255,
        ];
      }
      for (let s = 0; s < last; s += 1) {
        if (v >= LIGHT_STEPS[s] && v <= LIGHT_STEPS[s + 1]) {
          const f = (v - LIGHT_STEPS[s]) / (LIGHT_STEPS[s + 1] - LIGHT_STEPS[s]);
          return [
            (LIGHT_COLORS[s][0] + (LIGHT_COLORS[s + 1][0] - LIGHT_COLORS[s][0]) * f) / 255,
            (LIGHT_COLORS[s][1] + (LIGHT_COLORS[s + 1][1] - LIGHT_COLORS[s][1]) * f) / 255,
            (LIGHT_COLORS[s][2] + (LIGHT_COLORS[s + 1][2] - LIGHT_COLORS[s][2]) * f) / 255,
          ];
        }
      }
      return [0, 0, 0];
    };

    let ribSum = 0;
    let ribActiveCount = 0;

    for (let i = 0; i < this.cellCount; i += 1) {
      const rib = this.ribGrid[i];
      const fib = this.fibGrid[i];
      const light = rib + fib;

      if (rib > 0.1) {
        ribSum += rib;
        ribActiveCount += 1;
      }

      // Smoke
      const grown = smoothstep(0.0, SMOKE_TIMES[2], seconds - SMOKE_TIMES[0] - this.smDelay[i]);
      let smR = 0;
      let smG = 0;
      let smB = 0;
      if (grown > 0.005 || haloFade > 0.005 || fillFade > 0.005) {
        const ax = this.smDriftX[i];
        const ay = this.smDriftY[i];
        const first = TAU * SMOKE_LINES[0] * this.smWide[i] + 1.6 * (ax * cosP + ay * sinP) - smokePhase;
        const second = TAU * SMOKE_LINES[1] * this.smThin[i] + 1.2 * (ay * cosP - ax * sinP) - 2 * smokePhase;
        const gA = smoothstep(0.25, 0.95, 0.5 + 0.5 * Math.cos(TAU * 2 * this.smGateA[i] + smokePhase));
        const gB = smoothstep(0.25, 0.95, 0.5 + 0.5 * Math.cos(TAU * 2 * this.smGateB[i] - smokePhase));
        const wave = 0.5 + 0.5 * Math.cos(first);
        const veil = (0.5 + 0.5 * gA) * smoothstep(0.5, 0.95, wave);
        const eDiff = (wave - 0.55) / 0.2;
        const edge = (0.3 + 0.7 * gA) * Math.exp(-(eDiff * eDiff));
        const wCos = 0.5 + 0.5 * Math.cos(second);
        const w2 = wCos * wCos;
        const wisp = (0.2 + 0.8 * veil) * gB * w2 * w2 * wCos; // ^5
        const str =
          this.smStrength[i] *
          grown *
          (SMOKE_VEIL * veil + SMOKE_EDGE * edge + SMOKE_WISP * wisp + SMOKE_HAZE);
        const crest = Math.min(0.5, 0.6 * (edge + wisp));
        const scR = this.smColR[i] + (SMOKE_CREST[0] - this.smColR[i]) * crest;
        const scG = this.smColG[i] + (SMOKE_CREST[1] - this.smColG[i]) * crest;
        const scB = this.smColB[i] + (SMOKE_CREST[2] - this.smColB[i]) * crest;
        const hf = this.smHalo[i] * haloFade + FILL_LIGHT * this.smFill[i] * fillFade;
        smR = scR * str + hf * HALO_COLOR[0];
        smG = scG * str + hf * HALO_COLOR[1];
        smB = scB * str + hf * HALO_COLOR[2];
      }

      const [lr, lg, lb] = interpColor(light);
      const smKeep = Math.max(0, Math.min(1, 1 - 0.8 * light));
      this.cellR[i] = smR * smKeep + lr;
      this.cellG[i] = smG * smKeep + lg;
      this.cellB[i] = smB * smKeep + lb;
      this.cellMat[i] = rib > 0.1 ? RIBBON_M : fib > 0.06 ? FIBER_M : SMOKE_M;
    }

    // 5. Twinkling star flares
    for (let i = 0; i < SPARKLES; i += 1) {
      const pBase = 0.5 + 0.5 * Math.cos(TAU * (this.spkRate[i] * turn + this.spkPhase[i]));
      const p2 = pBase * pBase;
      const p4 = p2 * p2;
      const pulse = p4 * p2 * pBase * smoothstep(this.spkStart[i], this.spkStart[i] + 0.3, seconds);
      if (pulse <= 0.03) continue;

      const starLight = SPARKLE_LIGHT * pulse;
      const arm = this.spkSize[i] * (0.45 + 0.55 * pulse) * k;
      const sx = (this.spkX[i] - CAMERA_CENTER_X) * k + halfW;
      const sy = (this.spkY[i] - CAMERA_CENTER_Y) * k + halfH;
      const reach = Math.ceil(1.4 * arm);
      const cMin = Math.max(0, Math.floor((sx - reach) / cellW));
      const cMax = Math.min(cols - 1, Math.floor((sx + reach) / cellW));
      const rMin = Math.max(0, Math.floor((sy - reach) / cellH));
      const rMax = Math.min(rows - 1, Math.floor((sy + reach) / cellH));
      const thin = Math.max(2.2, 1.25 * k);
      const armScale = Math.max(4, 0.55 * arm);
      const coreR = Math.max(3, 2.8 * k);

      for (let r = rMin; r <= rMax; r += 1) {
        const dy = Math.abs((r + 0.5) * cellH - sy);
        for (let c = cMin; c <= cMax; c += 1) {
          const dx = Math.abs((c + 0.5) * cellW - sx);
          const s =
            starLight *
            (Math.exp(-((dy / thin) ** 2) - ((dx / armScale) ** 2)) +
              Math.exp(-((dx / thin) ** 2) - ((dy / armScale) ** 2)) +
              0.9 * Math.exp(-(dx * dx + dy * dy) / (coreR * coreR)));
          if (s < 0.02) continue;
          const idx = r * cols + c;
          this.cellR[idx] += s * SPARKLE_COLOR[0];
          this.cellG[idx] += s * SPARKLE_COLOR[1];
          this.cellB[idx] += s * SPARKLE_COLOR[2];
          if (s > 0.35) this.cellMat[idx] = SPARK_M;
        }
      }
    }

    // 6. Soft rose-purple bloom directly on cell grid (0.15ms!)
    const breath = 1 + 0.5 * GLOW_BREATH * Math.sin(TAU * ((seconds - HEART_INTRO_SECONDS) / HEART_LOOP_SECONDS));
    for (let i = 0; i < this.cellCount; i += 1) {
      const r = Math.min(1.1, this.cellR[i]);
      const g = Math.min(1.1, this.cellG[i]);
      const b = Math.min(1.1, this.cellB[i]);
      const peak = Math.max(r, g, b);
      const gate = peak > 0.34 ? Math.min(1, (peak - 0.34) / 0.66) : 0;
      this.bloomSrcR[i] = r * gate;
      this.bloomSrcG[i] = g * gate;
      this.bloomSrcB[i] = b * gate;
    }

    boxBlurScalar(this.bloomSrcR, this.bloomOutR, rows, cols, 3);
    boxBlurScalar(this.bloomOutR, this.blurTmp, rows, cols, 4);
    boxBlurScalar(this.blurTmp, this.bloomOutR, rows, cols, 4);

    boxBlurScalar(this.bloomSrcG, this.bloomOutG, rows, cols, 3);
    boxBlurScalar(this.bloomOutG, this.blurTmp, rows, cols, 4);
    boxBlurScalar(this.blurTmp, this.bloomOutG, rows, cols, 4);

    boxBlurScalar(this.bloomSrcB, this.bloomOutB, rows, cols, 3);
    boxBlurScalar(this.bloomOutB, this.blurTmp, rows, cols, 4);
    boxBlurScalar(this.blurTmp, this.bloomOutB, rows, cols, 4);

    // 7. Render ASCII glyphs + soft bloom backdrop into Uint32Array pixel buffer
    pixels.fill(0xff000000);
    const imgW = this.imgW;
    let letters = 0;

    const expose = (v: number): number => {
      const c = v * BRIGHTNESS;
      return c > 0.75 ? 1 - 0.25 * Math.exp(-(c - 0.75) / 0.25) : c;
    };

    for (let r = 0; r < rows; r += 1) {
      const rowOff = r * cols;
      for (let c = 0; c < cols; c += 1) {
        const idx = rowOff + c;
        const gr = Math.max(0, this.bloomOutR[idx] * BLOOM_TINT[0] * breath - 0.002);
        const gg = Math.max(0, this.bloomOutG[idx] * BLOOM_TINT[1] * breath - 0.002);
        const gb = Math.max(0, this.bloomOutB[idx] * BLOOM_TINT[2] * breath - 0.002);

        const cr = this.cellR[idx] + GLOW_TINT * gr;
        const cg = this.cellG[idx] + GLOW_TINT * gg;
        const cb = this.cellB[idx] + GLOW_TINT * gb;
        const peak = Math.max(cr, cg, cb);

        const mat = this.cellMat[idx];
        const baseX = c * cellW;
        const baseY = r * cellH;

        if (peak < DARKEST_LETTER || mat === NONE_M) {
          if (gr > 0.01 || gg > 0.01 || gb > 0.01) {
            const bgR = Math.min(255, (gr * 255) | 0);
            const bgG = Math.min(255, (gg * 255) | 0);
            const bgB = Math.min(255, (gb * 255) | 0);
            const packedBg = (255 << 24) | (bgB << 16) | (bgG << 8) | bgR;
            for (let py = 0; py < cellH; py += 1) {
              const dstRow = (baseY + py) * imgW + baseX;
              for (let px = 0; px < cellW; px += 1) {
                pixels[dstRow + px] = packedBg;
              }
            }
          }
          continue;
        }

        // Pick edge-orientation glyph on strong gradient cells, else word letter
        const lL = c > 0 ? this.cellR[idx - 1] * 0.3 + this.cellG[idx - 1] * 0.59 + this.cellB[idx - 1] * 0.11 : 0;
        const lR = c + 1 < cols ? this.cellR[idx + 1] * 0.3 + this.cellG[idx + 1] * 0.59 + this.cellB[idx + 1] * 0.11 : 0;
        const lU = r > 0 ? this.cellR[idx - cols] * 0.3 + this.cellG[idx - cols] * 0.59 + this.cellB[idx - cols] * 0.11 : 0;
        const lD = r + 1 < rows ? this.cellR[idx + cols] * 0.3 + this.cellG[idx + cols] * 0.59 + this.cellB[idx + cols] * 0.11 : 0;
        const gx = lR - lL;
        const gy = lD - lU;
        const grad = Math.hypot(gx, gy);

        let chIdx: number;
        if (mat !== SPARK_M && grad > 0.14 && this.edgeCodes.length > 0) {
          const ang = (Math.atan2(gy, gx) + Math.PI) / TAU;
          chIdx = this.edgeCodes[Math.floor(ang * this.edgeCodes.length) % this.edgeCodes.length];
        } else {
          const codes = this.wordCodes[mat] ?? this.wordCodes[SMOKE_M];
          chIdx = codes[(c + 5 * r) % codes.length];
        }

        if (chIdx === this.blankIdx || chIdx < 0) continue;
        letters += 1;

        const fr = Math.min(255, (expose(cr) * 255) | 0);
        const fg = Math.min(255, (expose(cg) * 255) | 0);
        const fb = Math.min(255, (expose(cb) * 255) | 0);

        const bgR = Math.max((fr * CELL_FILL) | 0, Math.min(255, (gr * 255) | 0));
        const bgG = Math.max((fg * CELL_FILL) | 0, Math.min(255, (gg * 255) | 0));
        const bgB = Math.max((fb * CELL_FILL) | 0, Math.min(255, (gb * 255) | 0));

        const mask = this.glyphMasks[chIdx];
        for (let py = 0; py < cellH; py += 1) {
          const dstRow = (baseY + py) * imgW + baseX;
          const mRow = py * cellW;
          for (let px = 0; px < cellW; px += 1) {
            const a = mask[mRow + px] / 255;
            const pr = Math.max(bgR, (fr * a + bgR * (1 - a)) | 0);
            const pg = Math.max(bgG, (fg * a + bgG * (1 - a)) | 0);
            const pb = Math.max(bgB, (fb * a + bgB * (1 - a)) | 0);
            pixels[dstRow + px] = (255 << 24) | (pb << 16) | (pg << 8) | pr;
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);

    // Drawn % across STROKES
    let drawnAcc = 0;
    for (let i = 0; i < STROKES.length; i += 1) {
      const [s0, s1] = STROKES[i][3];
      drawnAcc += Math.max(0, Math.min(1, (seconds - s0) / (s1 - s0)));
    }
    const heartPct = drawnAcc / STROKES.length;
    const glowPct = ribActiveCount > 0 ? Math.min(1, ribSum / ribActiveCount / 1.15) : 0;

    return { heartPct, glowPct, letters };
  }
}
