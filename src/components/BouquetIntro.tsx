import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { AsciiRenderer } from '../utils/asciiRenderer';
import {
  BouquetEngine,
  FULL_ANIMATION_SECONDS,
} from '../utils/bouquetEngine';

interface BouquetIntroProps {
  onStartExit?: () => void;
  onComplete: () => void;
}

const AUTO_EXIT_MS = FULL_ANIMATION_SECONDS * 1000;
const FADE_OUT_MS = 700;

export default function BouquetIntro({
  onStartExit,
  onComplete,
}: BouquetIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BouquetEngine | null>(null);
  const rotStatRef = useRef<HTMLSpanElement | null>(null);
  const lettersStatRef = useRef<HTMLSpanElement | null>(null);
  const buttonLabelRef = useRef<HTMLSpanElement | null>(null);

  const exitingRef = useRef<boolean>(false);
  const completeTimerRef = useRef<number | null>(null);
  const onStartExitRef = useRef(onStartExit);
  const onCompleteRef = useRef(onComplete);
  onStartExitRef.current = onStartExit;
  onCompleteRef.current = onComplete;

  const [isExiting, setIsExiting] = useState(false);

  const triggerExit = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setIsExiting(true);
    onStartExitRef.current?.();
    completeTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, FADE_OUT_MS);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = AsciiRenderer.create(canvas);
    if (!renderer) {
      onStartExitRef.current?.();
      onCompleteRef.current();
      return;
    }

    if (!engineRef.current) {
      engineRef.current = new BouquetEngine();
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

      if (!switchedLabel && seconds >= 4.0) {
        switchedLabel = true;
        if (buttonLabelRef.current) {
          buttonLabelRef.current.textContent = 'Enter Vol. 25.12';
        }
      }

      if (now - lastHudUpdate >= 60) {
        lastHudUpdate = now;
        const deg = ((metrics.angleDeg % 360) + 360) % 360;
        const degStr = deg.toFixed(2).padStart(6, '0');
        const bloomStr = `${Math.round(metrics.bloomPct * 100)}%`.padStart(4, ' ');
        if (rotStatRef.current) {
          rotStatRef.current.textContent = `rotation ${degStr}°   bloom ${bloomStr}`;
        }
        if (lettersStatRef.current) {
          lettersStatRef.current.textContent = `letters ${metrics.letters.toLocaleString()}`;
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

  return (
    <div
      className={`bouquet-intro ${isExiting ? 'is-exiting' : ''}`}
      role="dialog"
      aria-label="Opening Bouquet Animation"
      data-testid="bouquet-intro"
    >
      <canvas ref={canvasRef} className="bouquet-intro__canvas" />

      <div className="bouquet-intro__hud" aria-hidden="true">
        <span className="bouquet-intro__brand">THE BHONDU EDIT &bull; VOL. 25.12</span>
        <span ref={rotStatRef} className="bouquet-intro__stat">
          rotation 030.00&deg;&nbsp;&nbsp;&nbsp;bloom&nbsp;&nbsp;&nbsp;0%
        </span>
        <span ref={lettersStatRef} className="bouquet-intro__stat">
          letters 0
        </span>
      </div>

      <button
        type="button"
        className="bouquet-intro__skip"
        onClick={triggerExit}
        data-testid="bouquet-intro-enter"
      >
        <span ref={buttonLabelRef}>Skip Intro</span>
        <ArrowRight size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
