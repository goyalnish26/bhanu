import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight } from 'lucide-react';
import { AsciiRenderer } from '../utils/asciiRenderer';
import {
  HEART_FULL_SECONDS,
  HEART_INTRO_SECONDS,
  HeartEngine,
} from '../utils/heartEngine';

interface HeartFinaleOverlayProps {
  onComplete: () => void;
}

const AUTO_EXIT_MS = HEART_FULL_SECONDS * 1000;
const FADE_OUT_MS = 700;

export default function HeartFinaleOverlay({ onComplete }: HeartFinaleOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<HeartEngine | null>(null);
  const statRef = useRef<HTMLSpanElement | null>(null);
  const lettersRef = useRef<HTMLSpanElement | null>(null);
  const btnLabelRef = useRef<HTMLSpanElement | null>(null);

  const exitingRef = useRef<boolean>(false);
  const completeTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [isExiting, setIsExiting] = useState(false);

  const triggerExit = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setIsExiting(true);
    completeTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, FADE_OUT_MS);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = AsciiRenderer.create(canvas);
    if (!renderer) {
      onCompleteRef.current();
      return;
    }

    if (!engineRef.current) {
      engineRef.current = new HeartEngine();
    }
    const engine = engineRef.current;

    const syncSize = () => engine.resize(renderer, canvas.clientWidth, canvas.clientHeight);
    syncSize();

    // Phones fire resize while the address bar moves, so wait for it to settle
    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(syncSize, 120);
    };
    window.addEventListener('resize', onResize);

    const startTime = performance.now();
    let lastHudUpdate = -100;
    let switchedLabel = false;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsedMs = now - startTime;
      const seconds = elapsedMs / 1000;

      const metrics = engine.renderFrame(renderer, seconds);

      if (!switchedLabel && seconds >= HEART_INTRO_SECONDS) {
        switchedLabel = true;
        if (btnLabelRef.current) {
          btnLabelRef.current.textContent = 'Back to Birthday Room';
        }
      }

      if (now - lastHudUpdate >= 65) {
        lastHudUpdate = now;
        const heartStr = `${Math.round(metrics.heartPct * 100)}%`.padStart(4, ' ');
        const glowStr = `${Math.round(metrics.glowPct * 100)}%`.padStart(4, ' ');
        if (statRef.current) {
          statRef.current.textContent = `heart ${heartStr}   glow ${glowStr}`;
        }
        if (lettersRef.current) {
          lettersRef.current.textContent = `letters ${metrics.letters.toLocaleString()}`;
        }
      }

      if (!exitingRef.current && elapsedMs >= AUTO_EXIT_MS) {
        triggerExit();
      }

      if (!exitingRef.current || elapsedMs < AUTO_EXIT_MS + FADE_OUT_MS) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
      renderer.dispose();
    };
  }, [triggerExit]);

  const content = (
    <div
      className={`heart-overlay ${isExiting ? 'is-exiting' : ''}`}
      role="dialog"
      aria-label="Birthday Heart Light Animation"
      data-testid="heart-finale-overlay"
    >
      <canvas ref={canvasRef} className="heart-overlay__canvas" />

      <div className="heart-overlay__hud" aria-hidden="true">
        <span className="heart-overlay__brand">THE BHONDU EDIT &bull; VOL. 25.12</span>
        <span ref={statRef} className="heart-overlay__stat">
          heart&nbsp;&nbsp;&nbsp;0%&nbsp;&nbsp;&nbsp;glow&nbsp;&nbsp;&nbsp;0%
        </span>
        <span ref={lettersRef} className="heart-overlay__stat">
          letters 0
        </span>
      </div>

      <button
        type="button"
        className="heart-overlay__close"
        onClick={triggerExit}
        data-testid="heart-overlay-close"
      >
        <span ref={btnLabelRef}>Skip Animation</span>
        <ArrowRight size={14} aria-hidden="true" />
      </button>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(content, document.body)
    : content;
}
