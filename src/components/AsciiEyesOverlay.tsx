import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { MEDIA_SLOTS } from '../config/mediaManifest';
import { AsciiRenderer } from '../utils/asciiRenderer';

export interface AsciiEyesOverlayProps {
  onComplete: () => void;
  ctaLabel?: string;
}

/** Brightness ramp (darkest -> brightest), ordered by how much of the cell each letter covers. */
const ASCII_RAMP = ' .:-=+*coa#@';
const NOISE_CHARS = '@#*+:.';
const INK = [247, 239, 226] as const;
const GROUND = [5, 4, 4] as const;
/** Faint light behind each letter; higher values make it look like video instead of text. */
const BACK_LIGHT = 0.03;
/** Local contrast boost that keeps lashes and irises crisp at letter resolution. */
const SHARPEN = 2;
/** Seconds for a letter to follow the 30fps video, which gives motion at full frame rate. */
const FOLLOW_SECONDS = 0.045;
const ZOOM = 0.22;
/** Share of the source width that must stay visible so tall phones show both eyes. */
const MIN_VISIBLE_WIDTH = 0.74;

/** Timeline milestones (seconds) */
const T_SILENCE_END = 0.75;
const T_RANDOM_END = 2.6;
const T_EYES_ASSEMBLE_END = 5.8;
const T_FACE_REVEAL_END = 8.4;
const T_ZOOM_START = 7.8;
const T_ZOOM_END = 12.0;
const T_MESSAGE_START = 10.6;
const T_MESSAGE_FULL = 12.6;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
}

/** Deterministic fast hash in [0, 1] for stable per-cell reveal & flicker. */
function hashCell(col: number, row: number, seed = 1337): number {
  let n = col * 374761393 + row * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

export default function AsciiEyesOverlay({
  onComplete,
  ctaLabel = 'Enter Act III — Twilight',
}: AsciiEyesOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const contrastRef = useRef<number>(1.38);
  const startTimeRef = useRef<number>(0);
  const exitingRef = useRef<boolean>(false);
  const exitTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [isExiting, setIsExiting] = useState(false);
  const [contrast, setContrast] = useState<number>(1.38);
  const [sourceMode, setSourceMode] = useState<'video' | 'photo'>('photo');
  const [showMessage, setShowMessage] = useState(false);

  const updateContrast = useCallback((val: number) => {
    contrastRef.current = val;
    setContrast(val);
  }, []);

  const triggerExit = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setIsExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, 640);
  }, []);

  const handleReplay = useCallback(() => {
    startTimeRef.current = performance.now();
    setShowMessage(false);
    const v = videoRef.current;
    if (v && v.readyState >= 2) {
      try {
        v.currentTime = 0;
        void v.play();
      } catch {
        /* autoplay fallback keeps looping silently */
      }
    }
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') triggerExit();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, [triggerExit]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = AsciiRenderer.create(canvas);
    if (!renderer) {
      onCompleteRef.current();
      return;
    }

    const sampleCanvas = document.createElement('canvas');
    const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

    // Preload reference photograph (instant reliable base + crisp eye details)
    const refImg = new Image();
    refImg.decoding = 'async';
    refImg.src = MEDIA_SLOTS.herEyesBanner.src;

    // Prepare landscape 16:9 reference video for live blinking & eye movements
    const video = document.createElement('video');
    video.src = MEDIA_SLOTS.herEyesVideo.src;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    videoRef.current = video;

    let videoUsable = false;
    const markVideoReady = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0 && video.readyState >= 2) {
        videoUsable = true;
        setSourceMode('video');
        void video.play().catch(() => {
          /* photo fallback stays crisp */
        });
      }
    };
    video.addEventListener('loadeddata', markVideoReady);
    video.addEventListener('canplay', markVideoReady);
    video.load();

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let cols = 0;
    let rows = 0;

    // Precomputed per-cell arrays (zero allocations during animation loop)
    let eyeDist = new Float32Array(0);
    let cellNoise = new Float32Array(0);
    let cellSeed = new Uint8Array(0);
    let rawLum = new Float32Array(0);
    let targetLum = new Float32Array(0);
    let shownLum = new Float32Array(0);
    const histogram = new Uint32Array(256);
    let black = 0;
    let white = 1;

    // Skips the GPU->CPU readback when the video still shows the same frame
    let lastSampleKey = '';

    const noiseGlyphs = [...NOISE_CHARS].map((ch) => ASCII_RAMP.indexOf(ch));

    const buildGrid = () => {
      const changed = renderer.resize({
        cellCssWidth: Math.min(9, Math.max(4, canvas.clientWidth / 205)),
        aspect: 0.6,
        chars: [...ASCII_RAMP],
        weight: 600,
        maxZoom: 1 + ZOOM,
      });
      if (!changed) return;

      cols = renderer.cols;
      rows = renderer.rows;
      sampleCanvas.width = cols;
      sampleCanvas.height = rows;
      if (sampleCtx) sampleCtx.imageSmoothingQuality = 'high';

      const total = cols * rows;
      eyeDist = new Float32Array(total);
      cellNoise = new Float32Array(total);
      cellSeed = new Uint8Array(total);
      rawLum = new Float32Array(total);
      targetLum = new Float32Array(total);
      shownLum = new Float32Array(total);

      for (let r = 0; r < rows; r++) {
        const ny = (r + 0.5) / rows;
        for (let c = 0; c < cols; c++) {
          const nx = (c + 0.5) / cols;
          const idx = r * cols + c;
          const dx = (nx - 0.5) / 0.42;
          const dy = (ny - 0.48) / 0.22;
          eyeDist[idx] = Math.sqrt(dx * dx + dy * dy);
          cellNoise[idx] = hashCell(c, r, 73);
          cellSeed[idx] = Math.floor(hashCell(c, r, 211) * noiseGlyphs.length);
        }
      }

      lastSampleKey = '';
    };

    buildGrid();
    let resizeTimer: number | null = null;
    const onResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(buildGrid, 100);
    };
    window.addEventListener('resize', onResize, { passive: true });

    startTimeRef.current = performance.now();
    let msgShown = false;
    let rafId = 0;
    let lastFrame = performance.now();

    const sampleFrame = (source: HTMLVideoElement | HTMLImageElement, isVideo: boolean) => {
      if (!sampleCtx) return;
      const key = isVideo
        ? `v:${(source as HTMLVideoElement).currentTime.toFixed(3)}:${cols}x${rows}`
        : `i:${cols}x${rows}`;
      if (key === lastSampleKey) return;

      const sw = isVideo
        ? (source as HTMLVideoElement).videoWidth
        : (source as HTMLImageElement).naturalWidth;
      const sh = isVideo
        ? (source as HTMLVideoElement).videoHeight
        : (source as HTMLImageElement).naturalHeight;
      if (!sw || !sh) return;

      // Aspect-preserving cover crop; tall screens get a centred band that fades to black instead
      const targetAspect = (cols * renderer.cellW) / (rows * renderer.cellH);
      const cropW = Math.min(sw, Math.max(sh * targetAspect, sw * MIN_VISIBLE_WIDTH));
      const cropH = Math.min(sh, cropW / targetAspect);
      const sx = Math.max(0, Math.min(sw - cropW, sw * (isVideo ? 0.54 : 0.42) - cropW * 0.5));
      const sy = Math.max(0, Math.min(sh - cropH, sh * (isVideo ? 0.5 : 0.52) - cropH * 0.5));
      const bandRows = Math.min(rows, Math.round((rows * cropH * targetAspect) / cropW));
      const isBand = bandRows < rows;
      const bandTop = isBand ? Math.max(0, Math.round(rows * 0.48 - bandRows * 0.6)) : 0;

      sampleCtx.fillStyle = '#000';
      sampleCtx.fillRect(0, 0, cols, rows);
      sampleCtx.drawImage(source, sx, sy, cropW, cropH, 0, bandTop, cols, bandRows);
      const pixels = sampleCtx.getImageData(0, 0, cols, rows).data;
      const firstSample = lastSampleKey === '';
      lastSampleKey = key;

      // Rec. 709 luminance plus a histogram for automatic black and white points
      histogram.fill(0);
      const total = bandRows * cols;
      const bandEnd = bandTop * cols + total;
      for (let i = 0; i < rawLum.length; i++) {
        const p = i * 4;
        const lum = 0.2126 * pixels[p] + 0.7152 * pixels[p + 1] + 0.0722 * pixels[p + 2];
        rawLum[i] = lum / 255;
        if (i >= bandTop * cols && i < bandEnd) histogram[lum | 0] += 1;
      }
      let low = 0;
      for (let sum = histogram[0]; sum < total * 0.03 && low < 255; sum += histogram[low]) low += 1;
      let high = 255;
      for (let sum = histogram[255]; sum < total * 0.02 && high > 0; sum += histogram[high]) high -= 1;
      const ease = firstSample ? 1 : 0.1;
      black += (low / 255 - black) * ease;
      white += (Math.max(low + 24, high) / 255 - white) * ease;

      const range = 1 / (white - black);
      for (let r = 0; r < rows; r++) {
        const up = r > 0 ? -cols : 0;
        const down = r < rows - 1 ? cols : 0;
        const inset = Math.min(r - bandTop, bandTop + bandRows - 1 - r) / bandRows;
        const fade = isBand ? smoothstep(0, 0.2, inset) : 1;
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const left = c > 0 ? -1 : 0;
          const right = c < cols - 1 ? 1 : 0;
          const around =
            (rawLum[i + up] + rawLum[i + down] + rawLum[i + left] + rawLum[i + right]) / 4;
          targetLum[i] =
            fade * clamp01((rawLum[i] + (rawLum[i] - around) * SHARPEN - black) * range);
        }
      }
      if (firstSample) shownLum.set(targetLum);
    };

    const tick = (now: number) => {
      const elapsed = reducedMotion ? T_MESSAGE_FULL + 1 : (now - startTimeRef.current) / 1000;

      if (!msgShown && elapsed >= T_MESSAGE_START) {
        msgShown = true;
        setShowMessage(true);
      }

      const { ink, back } = renderer;
      ink.fill(0);
      for (let i = 0; i < back.length; i += 4) {
        back[i] = GROUND[0];
        back[i + 1] = GROUND[1];
        back[i + 2] = GROUND[2];
      }

      const follow = 1 - Math.exp(-Math.min(0.1, (now - lastFrame) / 1000) / FOLLOW_SECONDS);
      lastFrame = now;
      let zoomScale = 1;

      if (elapsed >= T_SILENCE_END) {
        const useVideo =
          videoUsable && video.readyState >= 2 && video.videoWidth > 0 && !video.error;
        if (useVideo) sampleFrame(video, true);
        else if (refImg.complete && refImg.naturalWidth > 0) sampleFrame(refImg, false);

        if (lastSampleKey) {
          const rampLen = ASCII_RAMP.length - 1;
          const cFactor = contrastRef.current;

          const randomAppear = smoothstep(T_SILENCE_END, T_RANDOM_END, elapsed);
          const eyesAssemble = smoothstep(T_RANDOM_END - 0.35, T_EYES_ASSEMBLE_END, elapsed);
          const faceReveal = smoothstep(T_EYES_ASSEMBLE_END - 0.9, T_FACE_REVEAL_END, elapsed);
          const zoomProgress = reducedMotion
            ? 0
            : smoothstep(T_ZOOM_START, T_ZOOM_END, elapsed);
          zoomScale = 1 + zoomProgress * ZOOM;

          const quoteDim = 1 - smoothstep(T_MESSAGE_START, T_MESSAGE_FULL, elapsed) * 0.22;
          const flickerTick = Math.floor(elapsed * 14);

          for (let idx = 0; idx < shownLum.length; idx++) {
            shownLum[idx] += (targetLum[idx] - shownLum[idx]) * follow;
            const dist = eyeDist[idx];
            const noise = cellNoise[idx];

            // Region mask: eyes lock in FIRST, full surrounding face expands edge-to-edge
            const edge = clamp01((dist - 0.85) * 0.38 + noise * 0.22);
            const regionReveal =
              dist <= 1.0
                ? smoothstep(dist * 0.32, dist * 0.32 + 0.52, eyesAssemble * 1.15)
                : smoothstep(edge, edge + 0.32, faceReveal * 1.32);

            const randomPresence =
              noise < randomAppear * 0.36 ? randomAppear * (1 - eyesAssemble * 0.65) : 0;

            if (regionReveal <= 0.04 && randomPresence <= 0.05) continue;

            let glyph: number;
            let light: number;
            let glow = 0;

            if (regionReveal < 0.42 && randomPresence > 0.05) {
              glyph = noiseGlyphs[(cellSeed[idx] + flickerTick) % noiseGlyphs.length];
              light = randomPresence * 0.45;
            } else {
              // The square root of the 0..1 level opens up shadows around the eyes
              const lum = clamp01((Math.sqrt(shownLum[idx]) - 0.5) * cFactor + 0.34);
              glyph = Math.round(lum * rampLen);
              light = (0.3 + 0.7 * lum) * regionReveal * quoteDim;
              glow = lum * lum * BACK_LIGHT * regionReveal * quoteDim;
            }

            const o = idx * 4;
            for (let k = 0; k < 3; k++) {
              ink[o + k] = GROUND[k] + (INK[k] - GROUND[k]) * light;
              back[o + k] = GROUND[k] + (INK[k] - GROUND[k]) * glow;
            }
            ink[o + 3] = glyph;
          }
        }
      }
      renderer.draw(zoomScale, 0.5, 0.48);

      if (!exitingRef.current) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      video.removeEventListener('loadeddata', markVideoReady);
      video.removeEventListener('canplay', markVideoReady);
      video.pause();
      video.removeAttribute('src');
      video.load();
      renderer.dispose();
    };
  }, []);

  const content = (
    <div
      className={`ascii-eyes-overlay ${isExiting ? 'is-exiting' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Your Eyes — Cinematic ASCII Art Sequence"
      data-testid="ascii-eyes-overlay"
    >
      <canvas ref={canvasRef} className="ascii-eyes-overlay__canvas" />

      <div className="ascii-eyes-overlay__vignette" aria-hidden="true" />

      <div
        className={`ascii-eyes-overlay__message ${showMessage ? 'is-visible' : ''}`}
        aria-live="polite"
      >
        <p className="ascii-eyes-overlay__quote font-editorial">
          &ldquo;Of all the patterns in the universe, you&apos;re my favourite.&rdquo;
        </p>
        <span className="ascii-eyes-overlay__sub font-meta">
          {sourceMode === 'video' ? 'Rendered live from your video' : 'Rendered from your eyes portrait'} &bull; Entering Twilight
        </span>
      </div>

      <div className="ascii-eyes-overlay__controls">
        <label className="ascii-eyes-overlay__slider-wrap font-meta">
          <span>Contrast</span>
          <input
            type="range"
            min="0.95"
            max="2.1"
            step="0.05"
            value={contrast}
            onChange={(e) => updateContrast(Number(e.currentTarget.value))}
            aria-label="Adjust ASCII contrast"
            className="ascii-eyes-overlay__slider"
          />
        </label>

        <div className="ascii-eyes-overlay__btns">
          <button
            type="button"
            className="ascii-eyes-overlay__btn"
            onClick={handleReplay}
          >
            <RotateCcw size={13} aria-hidden="true" />
            Replay
          </button>

          <button
            type="button"
            className="ascii-eyes-overlay__btn ascii-eyes-overlay__btn--primary"
            onClick={triggerExit}
            data-testid="ascii-eyes-continue"
          >
            {ctaLabel}
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(content, document.body)
    : content;
}
