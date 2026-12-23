import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { MEDIA_SLOTS } from '../config/mediaManifest';

export interface AsciiEyesOverlayProps {
  onComplete: () => void;
  ctaLabel?: string;
}

/**
 * Brightness ramp (darkest -> brightest) for soft ivory characters on deep black.
 * Preserves actual highlights, lashes, irises, eyebrows, and bindi structure.
 */
const ASCII_RAMP = ' .:+*#%@';
const NOISE_CHARS = '@#%*+:.';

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
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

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

    let vw = 0;
    let vh = 0;
    let cols = 160;
    let rows = 60;
    let cellW = 8;
    let cellH = 14;
    let fontSize = 12;

    // Precomputed per-cell arrays (zero allocations during animation loop)
    let eyeDist = new Float32Array(0);
    let cellNoise = new Float32Array(0);
    let cellSeed = new Uint8Array(0);
    let colX = new Float32Array(0);
    let rowY = new Float32Array(0);

    // Cached pixel buffer avoids redundant GPU->CPU getImageData on duplicate video frames
    let cachedPixels: Uint8ClampedArray | null = null;
    let lastSampleKey = '';

    const buildGrid = () => {
      // Cap DPR at 1.5 for crisp monospace glyphs with much faster fillText throughput
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      vw = window.innerWidth;
      vh = window.innerHeight;

      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Edge-to-edge density across ALL 4 edges of the viewport
      const charAspect = 0.58; // monospace advance width / line-height
      cols = vw >= 1400 ? 188 : vw >= 1024 ? 156 : vw >= 720 ? 124 : 88;
      cellW = vw / cols;
      cellH = cellW / charAspect;
      rows = Math.max(24, Math.ceil(vh / cellH));
      fontSize = cellH * 0.99;

      // Recompute exact rowY so the last row touches the bottom edge cleanly
      sampleCanvas.width = cols;
      sampleCanvas.height = rows;

      const total = cols * rows;
      eyeDist = new Float32Array(total);
      cellNoise = new Float32Array(total);
      cellSeed = new Uint8Array(total);
      colX = new Float32Array(cols);
      rowY = new Float32Array(rows);

      for (let c = 0; c < cols; c++) {
        colX[c] = c * cellW;
      }
      for (let r = 0; r < rows; r++) {
        rowY[r] = r * cellH;
      }

      for (let r = 0; r < rows; r++) {
        const ny = (r + 0.5) / rows;
        for (let c = 0; c < cols; c++) {
          const nx = (c + 0.5) / cols;
          const idx = r * cols + c;
          const dx = (nx - 0.5) / 0.42;
          const dy = (ny - 0.48) / 0.22;
          eyeDist[idx] = Math.sqrt(dx * dx + dy * dy);
          cellNoise[idx] = hashCell(c, r, 73);
          cellSeed[idx] = Math.floor(hashCell(c, r, 211) * NOISE_CHARS.length);
        }
      }

      cachedPixels = null;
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

    // Precomputed ivory tint strings (0..15)
    const inkLut = Array.from({ length: 16 }, (_, i) => {
      const t = i / 15;
      const alpha = (0.09 + t * 0.91).toFixed(3);
      return `rgba(247, 239, 226, ${alpha})`;
    });

    const sampleFrame = (source: HTMLVideoElement | HTMLImageElement, isVideo: boolean) => {
      if (!sampleCtx) return null;
      const key = isVideo
        ? `v:${(source as HTMLVideoElement).currentTime.toFixed(3)}:${cols}x${rows}`
        : `i:${cols}x${rows}`;
      if (key === lastSampleKey && cachedPixels) {
        return cachedPixels;
      }

      const sw = isVideo
        ? (source as HTMLVideoElement).videoWidth
        : (source as HTMLImageElement).naturalWidth;
      const sh = isVideo
        ? (source as HTMLVideoElement).videoHeight
        : (source as HTMLImageElement).naturalHeight;
      if (!sw || !sh) return cachedPixels;

      // True aspect-preserving full-screen COVER crop (zero stretching!)
      const targetAspect = vw / vh;
      const srcAspect = sw / sh;
      let sx = 0;
      let sy = 0;
      let cropW = sw;
      let cropH = sh;

      if (srcAspect > targetAspect) {
        cropW = sh * targetAspect;
        const focusX = isVideo ? 0.5 : 0.42;
        sx = Math.max(0, Math.min(sw - cropW, sw * focusX - cropW * 0.5));
      } else {
        cropH = sw / targetAspect;
        const focusY = isVideo ? 0.5 : 0.52;
        sy = Math.max(0, Math.min(sh - cropH, sh * focusY - cropH * 0.5));
      }

      sampleCtx.fillStyle = '#000';
      sampleCtx.fillRect(0, 0, cols, rows);
      sampleCtx.drawImage(source, sx, sy, cropW, cropH, 0, 0, cols, rows);
      cachedPixels = sampleCtx.getImageData(0, 0, cols, rows).data;
      lastSampleKey = key;
      return cachedPixels;
    };

    const tick = (now: number) => {
      const elapsed = reducedMotion ? T_MESSAGE_FULL + 1 : (now - startTimeRef.current) / 1000;

      if (!msgShown && elapsed >= T_MESSAGE_START) {
        msgShown = true;
        setShowMessage(true);
      }

      ctx.fillStyle = '#050404';
      ctx.fillRect(0, 0, vw, vh);

      if (elapsed >= T_SILENCE_END && sampleCtx) {
        const useVideo =
          videoUsable && video.readyState >= 2 && video.videoWidth > 0 && !video.error;
        const imgData = useVideo
          ? sampleFrame(video, true)
          : refImg.complete && refImg.naturalWidth > 0
            ? sampleFrame(refImg, false)
            : null;

        if (imgData) {
          const rampLen = ASCII_RAMP.length - 1;
          const cFactor = contrastRef.current;

          const randomAppear = smoothstep(T_SILENCE_END, T_RANDOM_END, elapsed);
          const eyesAssemble = smoothstep(T_RANDOM_END - 0.35, T_EYES_ASSEMBLE_END, elapsed);
          const faceReveal = smoothstep(T_EYES_ASSEMBLE_END - 0.9, T_FACE_REVEAL_END, elapsed);
          const zoomProgress = reducedMotion
            ? 0
            : smoothstep(T_ZOOM_START, T_ZOOM_END, elapsed);
          const zoomScale = 1 + zoomProgress * 0.22;

          ctx.save();
          if (zoomScale > 1.001) {
            const ox = vw * 0.5;
            const oy = vh * 0.48;
            ctx.translate(ox, oy);
            ctx.scale(zoomScale, zoomScale);
            ctx.translate(-ox, -oy);
          }

          ctx.font = `400 ${fontSize.toFixed(2)}px "Cascadia Mono", Consolas, "Courier New", monospace`;
          ctx.textBaseline = 'top';

          const quoteDim = 1 - smoothstep(T_MESSAGE_START, T_MESSAGE_FULL, elapsed) * 0.22;
          const flickerTick = Math.floor(elapsed * 14);
          let lastInkIdx = -1;

          for (let r = 0; r < rows; r++) {
            const py = rowY[r];
            const rowOff = r * cols;

            for (let c = 0; c < cols; c++) {
              const idx = rowOff + c;
              const dist = eyeDist[idx];
              const noise = cellNoise[idx];

              // Region mask: eyes lock in FIRST, full surrounding face expands edge-to-edge
              const regionReveal =
                dist <= 1.0
                  ? smoothstep(dist * 0.32, dist * 0.32 + 0.52, eyesAssemble * 1.15)
                  : smoothstep(
                      clamp01((dist - 0.85) * 0.38 + noise * 0.22),
                      clamp01((dist - 0.85) * 0.38 + noise * 0.22) + 0.32,
                      faceReveal * 1.32,
                    );

              const randomPresence =
                noise < randomAppear * 0.36 ? randomAppear * (1 - eyesAssemble * 0.65) : 0;

              if (regionReveal <= 0.04 && randomPresence <= 0.05) continue;

              const pIdx = idx * 4;
              // Rec. 709 luminance + live contrast curve
              let lum =
                (0.2126 * imgData[pIdx] +
                  0.7152 * imgData[pIdx + 1] +
                  0.0722 * imgData[pIdx + 2]) /
                255;
              lum = clamp01((lum - 0.5) * cFactor + 0.5);
              lum = Math.pow(lum, 0.9);

              let ch: string;
              let inkIdx: number;

              if (regionReveal < 0.42 && randomPresence > 0.05) {
                ch = NOISE_CHARS[(cellSeed[idx] + flickerTick) % NOISE_CHARS.length];
                inkIdx = Math.min(15, Math.floor(randomPresence * 6.5));
              } else {
                const rIdx = Math.round(lum * rampLen);
                if (rIdx <= 0) continue;
                ch = ASCII_RAMP[rIdx];
                inkIdx = Math.min(
                  15,
                  Math.max(1, Math.round(lum * regionReveal * quoteDim * 15)),
                );
              }

              // Batch fillStyle updates to eliminate redundant Canvas state switches
              if (inkIdx !== lastInkIdx) {
                ctx.fillStyle = inkLut[inkIdx];
                lastInkIdx = inkIdx;
              }
              ctx.fillText(ch, colX[c], py);
            }
          }

          ctx.restore();
        }
      }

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
    };
  }, []);

  const content = (
    <div
      className={`ascii-eyes-overlay ${isExiting ? 'is-exiting' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Her Eyes — Cinematic ASCII Art Sequence"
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
          {sourceMode === 'video' ? 'Rendered live from her video' : 'Rendered from her eyes portrait'} &bull; Entering Twilight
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
