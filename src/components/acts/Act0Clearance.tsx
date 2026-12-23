import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { ArrowRight, Fingerprint, ShieldAlert } from 'lucide-react';
import { Padlock } from '@lucasmarkes/hairline/react';
import { releasePetals } from '../../utils/petals';
import { useEditorial } from '../../context/EditorialContext';
import '../../styles/acts01.css';

type Step = 'dossier' | 'seal';
type StallReason = 'stalled' | 'released' | null;

/**
 * Piecewise deceleration curve:
 * - 0..750ms: brisk climb (0% -> 48%)
 * - 750..1900ms: noticeable halfway slowdown (48% -> 81%)
 * - 1900..3300ms: heavy drag (81% -> 96.2%)
 * - 3300ms+: asymptotic struggle toward 99.4%, never finishing 100%
 */
function computePatienceProgress(elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  if (elapsedMs <= 750) {
    const t = elapsedMs / 750;
    return 48 * Math.pow(t, 0.92);
  }
  if (elapsedMs <= 1900) {
    const t = (elapsedMs - 750) / 1150;
    return 48 + 33 * (1 - Math.pow(1 - t, 1.9));
  }
  if (elapsedMs <= 3300) {
    const t = (elapsedMs - 1900) / 1400;
    return 81 + 15.2 * (1 - Math.pow(1 - t, 2.3));
  }
  const t = (elapsedMs - 3300) / 1400;
  return 96.2 + 3.2 * (1 - Math.exp(-t * 2.1));
}

function playTactileAudio(kind: 'peel' | 'snap') {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const duration = kind === 'snap' ? 0.14 : 0.24;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env =
        kind === 'snap'
          ? Math.exp((-i / bufferSize) * 6)
          : Math.sin((i / bufferSize) * Math.PI) * 0.4;
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = kind === 'snap' ? 1450 : 920;
    filter.Q.value = kind === 'snap' ? 1.8 : 2.6;

    const gain = ctx.createGain();
    gain.gain.value = kind === 'snap' ? 0.14 : 0.05;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 320);
  } catch {
    // Silent fallback when audio is restricted
  }
}

const WAX_PATH =
  'M110,12 C126,11 139,20 153,22 C168,24 182,36 190,49 C199,62 208,76 206,93 C205,109 211,123 204,139 C197,154 191,170 178,181 C165,191 150,203 134,203 C118,204 103,210 87,204 C71,199 54,194 42,181 C30,169 17,155 16,138 C15,122 10,106 16,90 C22,74 24,57 36,44 C48,31 63,20 79,18 C92,16 99,13 110,12 Z';

const WAX_CRUMBS = [
  { x: 58, y: 172, r: 2.2, threshold: 0.2 },
  { x: 148, y: 178, r: 2.6, threshold: 0.25 },
  { x: 82, y: 146, r: 1.8, threshold: 0.42 },
  { x: 138, y: 136, r: 2.4, threshold: 0.48 },
  { x: 96, y: 102, r: 2.0, threshold: 0.65 },
  { x: 126, y: 84, r: 1.7, threshold: 0.72 },
];

const THRESHOLD_MOTES = [
  { left: '8%', top: '18%', size: 3, delay: '0s', duration: '11s' },
  { left: '16%', top: '74%', size: 2, delay: '-2.5s', duration: '14s' },
  { left: '24%', top: '34%', size: 2.5, delay: '-5s', duration: '12s' },
  { left: '31%', top: '86%', size: 3, delay: '-1.8s', duration: '15s' },
  { left: '42%', top: '12%', size: 2, delay: '-7.2s', duration: '13s' },
  { left: '53%', top: '90%', size: 2.5, delay: '-3.4s', duration: '11.5s' },
  { left: '64%', top: '16%', size: 3, delay: '-6s', duration: '14.5s' },
  { left: '72%', top: '68%', size: 2, delay: '-0.9s', duration: '12.5s' },
  { left: '81%', top: '26%', size: 3.5, delay: '-4.2s', duration: '10.5s' },
  { left: '88%', top: '79%', size: 2.5, delay: '-8.1s', duration: '13.5s' },
  { left: '92%', top: '44%', size: 2, delay: '-2.1s', duration: '15.5s' },
  { left: '12%', top: '49%', size: 2.5, delay: '-6.7s', duration: '12.8s' },
  { left: '58%', top: '8%', size: 2, delay: '-4.8s', duration: '16s' },
  { left: '77%', top: '53%', size: 2, delay: '-9.4s', duration: '13.2s' },
];

export default function Act0Clearance() {
  const { setCurrentAct, setIsUnsealed, setActiveTrack, showToast } = useEditorial();

  const [step, setStep] = useState<Step>('dossier');
  const [progress, setProgress] = useState<number>(0);
  const [isHolding, setIsHolding] = useState<boolean>(false);
  const [stallReason, setStallReason] = useState<StallReason>(null);
  const [earlyReleaseHint, setEarlyReleaseHint] = useState<boolean>(false);

  // Realistic peel state (0 = stuck flat, 1 = completely peeled off)
  const [peel, setPeel] = useState<number>(0);
  const [isDraggingSeal, setIsDraggingSeal] = useState<boolean>(false);
  const [isPeelingAuto, setIsPeelingAuto] = useState<boolean>(false);
  const [isDetached, setIsDetached] = useState<boolean>(false);
  const [peelHint, setPeelHint] = useState<boolean>(false);
  const [showLightFlood, setShowLightFlood] = useState<boolean>(false);
  const [isEnteringPortal, setIsEnteringPortal] = useState<boolean>(false);
  const [sealArrivedFromPortal, setSealArrivedFromPortal] = useState<boolean>(false);

  const stageRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const holdElapsedRef = useRef<number>(0);
  const progressRef = useRef<number>(0);
  const holdingRef = useRef<boolean>(false);
  const stallRef = useRef<StallReason>(null);

  // Damped RAF pointer parallax state for Step 1 threshold chamber
  const parallaxTargetRef = useRef({ px: 0, py: 0, gx: 50, gy: 50 });
  const parallaxCurrentRef = useRef({ px: 0, py: 0, gx: 50, gy: 50 });
  const parallaxRafRef = useRef<number | null>(null);
  const parallaxLastTimeRef = useRef<number | null>(null);

  const darkStageRef = useRef<HTMLDivElement | null>(null);
  const sealStageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; startPeel: number; moved: boolean } | null>(
    null,
  );
  const peelRafRef = useRef<number | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const portalTimerRef = useRef<number | null>(null);
  const peelSoundPlayedRef = useRef<boolean>(false);

  const stopHoldLoop = useCallback(() => {
    holdingRef.current = false;
    setIsHolding(false);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastFrameRef.current = null;
  }, []);

  const triggerVerdict = useCallback(
    (reason: Exclude<StallReason, null>, finalProgress: number) => {
      if (stallRef.current) return;
      stallRef.current = reason;
      stopHoldLoop();
      progressRef.current = finalProgress;
      setProgress(finalProgress);
      setStallReason(reason);
      setEarlyReleaseHint(false);
    },
    [stopHoldLoop],
  );

  const startHold = useCallback(() => {
    if (stallRef.current || holdingRef.current) return;
    holdingRef.current = true;
    setIsHolding(true);
    setEarlyReleaseHint(false);
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      if (!holdingRef.current || stallRef.current) return;
      const prevTime = lastFrameRef.current ?? now;
      const dt = Math.min(64, now - prevTime);
      lastFrameRef.current = now;

      holdElapsedRef.current += dt;
      const base = computePatienceProgress(holdElapsedRef.current);
      // Subtle mechanical struggle tremor once stuck near 99%
      const tremor =
        holdElapsedRef.current > 3500
          ? Math.sin(holdElapsedRef.current * 0.032) * 0.08
          : 0;
      const next = Math.min(99.4, Math.max(progressRef.current, base) + tremor);
      progressRef.current = next;
      setProgress(next);

      if (holdElapsedRef.current >= 5100) {
        triggerVerdict('stalled', 99.4);
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [triggerVerdict]);

  const cancelHold = useCallback(() => {
    if (!holdingRef.current || stallRef.current) return;
    stopHoldLoop();

    // Once she felt it slow down past halfway and gave up -> catch her impatience!
    if (progressRef.current >= 54) {
      triggerVerdict('released', progressRef.current);
      return;
    }

    // Released very early (< 54%): gently roll back
    holdElapsedRef.current = 0;
    progressRef.current = 0;
    setProgress(0);
    setEarlyReleaseHint(true);
  }, [stopHoldLoop, triggerVerdict]);

  const goToSealStep = useCallback(() => {
    if (isEnteringPortal) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setStep('seal');
      return;
    }

    setIsEnteringPortal(true);
    portalTimerRef.current = window.setTimeout(() => {
      setSealArrivedFromPortal(true);
      setStep('seal');
      setIsEnteringPortal(false);
    }, 820);
  }, [isEnteringPortal]);

  // Complete wax seal detachment & flood into Act 1
  const finishDetach = useCallback(() => {
    if (isDetached) return;
    setIsDetached(true);
    setPeel(1);
    playTactileAudio('snap');
    releasePetals('burst');
    setShowLightFlood(true);

    transitionTimerRef.current = window.setTimeout(() => {
      setActiveTrack('teenage-dirtbag', true);
      setIsUnsealed(true);
      setCurrentAct(1);
      showToast('Vol. 25.12 unsealed — Happy Birthday, Bhondu.');
    }, 780);
  }, [isDetached, setActiveTrack, setCurrentAct, setIsUnsealed, showToast]);

  // Smooth progressive peel animation (for single tap/click, keyboard, or completing a drag >= 0.5)
  const animatePeelTo = useCallback(
    (fromValue: number, toValue: number, durationMs: number, onComplete?: () => void) => {
      if (peelRafRef.current !== null) {
        cancelAnimationFrame(peelRafRef.current);
        peelRafRef.current = null;
      }

      const startTime = performance.now();
      const tick = (now: number) => {
        const t = Math.max(0, Math.min(1, (now - startTime) / durationMs));
        // Weighted physical resistance at the start, crisp peel through the middle
        const eased =
          toValue > fromValue
            ? t < 0.25
              ? Math.pow(t / 0.25, 1.45) * 0.16
              : 0.16 + 0.84 * (1 - Math.pow(Math.max(0, 1 - (t - 0.25) / 0.75), 2.1))
            : 1 - Math.pow(Math.max(0, 1 - t), 2.4);

        const next = fromValue + (toValue - fromValue) * eased;
        setPeel(Number.isFinite(next) ? Math.max(0, Math.min(1, next)) : toValue);

        if (t < 1) {
          peelRafRef.current = requestAnimationFrame(tick);
        } else {
          peelRafRef.current = null;
          onComplete?.();
        }
      };

      peelRafRef.current = requestAnimationFrame(tick);
    },
    [],
  );

  const handleSealPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isDetached || isPeelingAuto) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingSeal(true);
    setPeelHint(false);
    peelSoundPlayedRef.current = false;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startPeel: peel,
      moved: false,
    };
  };

  const handleSealPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || isDetached || isPeelingAuto) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 6) {
      dragStartRef.current.moved = true;
      if (!peelSoundPlayedRef.current) {
        peelSoundPlayedRef.current = true;
        playTactileAudio('peel');
      }
    }

    // Pulling upward/across peels cleanly regardless of exact angle
    const upwardPull = Math.max(-dy * 0.85 + Math.abs(dx) * 0.4, dist * 0.75);
    const rawPeel = dragStartRef.current.startPeel + upwardPull / 145;
    const nextPeel = Number.isFinite(rawPeel) ? Math.min(1, Math.max(0, rawPeel)) : 0;
    setPeel(nextPeel);

    if (nextPeel >= 0.88) {
      dragStartRef.current = null;
      setIsDraggingSeal(false);
      finishDetach();
    }
  };

  const handleSealPointerUp = () => {
    if (!dragStartRef.current || isDetached) return;
    const wasClick = !dragStartRef.current.moved;
    dragStartRef.current = null;
    setIsDraggingSeal(false);

    if (wasClick) {
      // Single click/tap runs the full physical peel-back choreography
      setIsPeelingAuto(true);
      playTactileAudio('peel');
      animatePeelTo(peel, 1, 1080, () => {
        setIsPeelingAuto(false);
        finishDetach();
      });
      return;
    }

    if (peel >= 0.48) {
      setIsPeelingAuto(true);
      animatePeelTo(peel, 1, 420, () => {
        setIsPeelingAuto(false);
        finishDetach();
      });
    } else {
      // Elastic tacky wax settle back down onto paper
      setPeelHint(true);
      animatePeelTo(peel, 0, 320);
    }
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (stallRef.current) {
        goToSealStep();
        return;
      }
      if (!e.repeat) {
        startHold();
      }
    }
  };

  const handleKeyUp = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      cancelHold();
    }
  };

  const handleSealKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && !isDetached && !isPeelingAuto) {
      e.preventDefault();
      setIsPeelingAuto(true);
      playTactileAudio('peel');
      animatePeelTo(peel, 1, 1080, () => {
        setIsPeelingAuto(false);
        finishDetach();
      });
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (parallaxRafRef.current !== null) {
        cancelAnimationFrame(parallaxRafRef.current);
      }
      if (peelRafRef.current !== null) cancelAnimationFrame(peelRafRef.current);
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      if (portalTimerRef.current !== null) {
        window.clearTimeout(portalTimerRef.current);
      }
    };
  }, []);

  // Stop parallax RAF loop automatically if we leave the dossier step
  useEffect(() => {
    if (step !== 'dossier' && parallaxRafRef.current !== null) {
      cancelAnimationFrame(parallaxRafRef.current);
      parallaxRafRef.current = null;
      parallaxLastTimeRef.current = null;
    }
  }, [step]);

  const applyParallaxVars = useCallback(
    (px: number, py: number, gx: number, gy: number) => {
      const el = stageRef.current;
      if (!el) return;
      el.style.setProperty('--px', px.toFixed(4));
      el.style.setProperty('--py', py.toFixed(4));
      el.style.setProperty('--gx', `${gx.toFixed(2)}%`);
      el.style.setProperty('--gy', `${gy.toFixed(2)}%`);
    },
    [],
  );

  const startParallaxLoop = useCallback(() => {
    if (parallaxRafRef.current !== null) return;
    parallaxLastTimeRef.current = performance.now();

    const tick = (now: number) => {
      const prev = parallaxLastTimeRef.current ?? now;
      const dt = Math.min(48, Math.max(1, now - prev));
      parallaxLastTimeRef.current = now;

      // Frame-rate normalized damping (~0.09 per 60Hz frame)
      const alpha = 1 - Math.pow(1 - 0.09, dt / 16.667);
      const cur = parallaxCurrentRef.current;
      const tgt = parallaxTargetRef.current;

      cur.px += (tgt.px - cur.px) * alpha;
      cur.py += (tgt.py - cur.py) * alpha;
      cur.gx += (tgt.gx - cur.gx) * alpha;
      cur.gy += (tgt.gy - cur.gy) * alpha;

      const settled =
        Math.abs(tgt.px - cur.px) < 0.0008 &&
        Math.abs(tgt.py - cur.py) < 0.0008 &&
        Math.abs(tgt.gx - cur.gx) < 0.03 &&
        Math.abs(tgt.gy - cur.gy) < 0.03;

      if (settled) {
        cur.px = tgt.px;
        cur.py = tgt.py;
        cur.gx = tgt.gx;
        cur.gy = tgt.gy;
        applyParallaxVars(cur.px, cur.py, cur.gx, cur.gy);
        parallaxRafRef.current = null;
        parallaxLastTimeRef.current = null;
        return;
      }

      applyParallaxVars(cur.px, cur.py, cur.gx, cur.gy);
      parallaxRafRef.current = requestAnimationFrame(tick);
    };

    parallaxRafRef.current = requestAnimationFrame(tick);
  }, [applyParallaxVars]);

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const el = stageRef.current;
    if (!el) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const rect = el.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    const relX = Math.min(1, Math.max(0, (e.clientX - rect.left) / width));
    const relY = Math.min(1, Math.max(0, (e.clientY - rect.top) / height));
    const gxPct = relX * 100;
    const gyPct = relY * 100;

    if (e.pointerType === 'touch') {
      // Snap halo gently on touch without continuous tilt parallax
      parallaxTargetRef.current = { px: 0, py: 0, gx: gxPct, gy: gyPct };
      parallaxCurrentRef.current = { px: 0, py: 0, gx: gxPct, gy: gyPct };
      applyParallaxVars(0, 0, gxPct, gyPct);
      return;
    }

    const nx = (relX - 0.5) * 2;
    const ny = (relY - 0.5) * 2;
    parallaxTargetRef.current = { px: nx, py: ny, gx: gxPct, gy: gyPct };
    startParallaxLoop();
  };

  const handleStagePointerLeave = () => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    parallaxTargetRef.current = { px: 0, py: 0, gx: 50, gy: 50 };
    startParallaxLoop();
  };

  const updatePointerGlow = (clientX: number, clientY: number) => {
    const el = darkStageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${clientX - rect.left}px`);
    el.style.setProperty('--my', `${clientY - rect.top}px`);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    updatePointerGlow(e.clientX, e.clientY);
  };

  const handleMouseMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    updatePointerGlow(e.clientX, e.clientY);
  };

  const handleTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (touch) {
      updatePointerGlow(touch.clientX, touch.clientY);
    }
  };

  if (step === 'seal') {
    const peelPct = (peel * 100).toFixed(2);
    const keepPct = ((1 - peel) * 100).toFixed(2);

    return (
      <section
        ref={darkStageRef}
        className={`act0-dark-stage ${isDetached ? 'is-unfolding' : ''} ${
          sealArrivedFromPortal ? 'is-portal-arrived' : ''
        }`}
        onPointerMove={handlePointerMove}
        onMouseMove={handleMouseMove}
        onTouchMove={handleTouchMove}
        aria-label="Wax Seal Unsealing Chamber"
      >
        <div className="act0-dark-ambient" aria-hidden="true" />
        <div className="act0-dark-spotlight" aria-hidden="true" />
        {sealArrivedFromPortal ? (
          <div className="act0-chamber-echo" aria-hidden="true" />
        ) : null}

        {/* Physical Folio Envelope Flap Seam Behind the Seal */}
        <div className="act0-envelope-seam" aria-hidden="true">
          <div className="act0-envelope-flap-top" />
          <div className="act0-envelope-crease" />
          <div
            className={`act0-silk-ribbon ${peel > 0.45 ? 'is-parted' : ''}`}
            style={{
              gap: `${Math.round(peel * 34)}px`,
            }}
          >
            <span className="act0-silk-ribbon__half" />
            <span className="act0-silk-ribbon__half" />
          </div>
        </div>

        <div className="act0-filigree-layer" aria-hidden="true">
          <div className="act0-filigree-frame" />
          <p className="act0-marginalia tl font-handwritten">
            For Bhondu — Dec 25, 2026
          </p>
          <p className="act0-marginalia tr font-handwritten">
            Also responds to: Chhota Momo &amp; Noel
          </p>
          <p className="act0-marginalia bl font-handwritten">
            Must contain extra-spicy chutney &amp; coffee
          </p>
          <p className="act0-marginalia br font-handwritten">
            Your birthday issue, sealed up properly
          </p>
        </div>

        <div className="act0-matchstick-cursor" aria-hidden="true" />

        <div className="act0-seal-center">
          <p className="act0-seal-kicker font-meta">
            THE BHONDU EDIT • VOL. 25.12 • DEC 25, 2026
          </p>

          {/* Interactive 3D Peelable Wax Seal */}
          <div
            ref={sealStageRef}
            role="button"
            tabIndex={0}
            className={[
              'act0-wax-peel-stage',
              isDraggingSeal ? 'is-dragging' : '',
              isDetached ? 'is-detached' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onPointerDown={handleSealPointerDown}
            onPointerMove={handleSealPointerMove}
            onPointerUp={handleSealPointerUp}
            onPointerCancel={handleSealPointerUp}
            onKeyDown={handleSealKeyDown}
            aria-label="Grab and peel upward or tap the wax seal stamped B / 25.12 to enter the magazine"
          >
            {/* 1. Exposed Paper Residue Ring + Wax Crumbs */}
            <svg
              className="act0-wax-residue"
              viewBox="0 0 220 220"
              aria-hidden="true"
              style={{
                clipPath: `inset(${keepPct}% 0 0 0)`,
                opacity: Math.min(1, peel * 2.1),
              }}
            >
              <path
                d={WAX_PATH}
                fill="rgba(78, 16, 35, 0.28)"
                stroke="rgba(243, 198, 211, 0.14)"
                strokeDasharray="3 5"
                strokeWidth="1"
              />
              <circle
                cx="110"
                cy="110"
                r="76"
                fill="none"
                stroke="rgba(184, 59, 94, 0.25)"
                strokeWidth="1.2"
              />
              {WAX_CRUMBS.map((c, idx) =>
                peel >= c.threshold ? (
                  <circle
                    key={idx}
                    cx={c.x}
                    cy={c.y}
                    r={c.r}
                    fill="#7A1D38"
                    opacity="0.78"
                  />
                ) : null,
              )}
            </svg>

            {/* 2. Adhered Front Wax Seal (clips upward as peel progresses) */}
            <svg
              className="act0-wax-front"
              viewBox="0 0 220 220"
              aria-hidden="true"
              style={{
                clipPath: `inset(0 0 ${peelPct}% 0)`,
              }}
            >
              <defs>
                <radialGradient id="roseWaxBody" cx="36%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#C44368" />
                  <stop offset="48%" stopColor="#9E2A4B" />
                  <stop offset="86%" stopColor="#691730" />
                  <stop offset="100%" stopColor="#430D1E" />
                </radialGradient>
                <radialGradient id="roseWaxInner" cx="44%" cy="38%" r="60%">
                  <stop offset="0%" stopColor="#8E2342" />
                  <stop offset="78%" stopColor="#6B1831" />
                  <stop offset="100%" stopColor="#4D1023" />
                </radialGradient>
                <linearGradient id="champagneFoil" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FBF5EE" />
                  <stop offset="52%" stopColor="#F3C6D3" />
                  <stop offset="100%" stopColor="#D799AE" />
                </linearGradient>
              </defs>

              <path
                d={WAX_PATH}
                fill="url(#roseWaxBody)"
                stroke="#F3C6D3"
                strokeOpacity="0.34"
                strokeWidth="1.25"
              />

              {/* Subtle poured wax specular lip */}
              <path
                d="M44,58 C56,36 82,24 114,22"
                fill="none"
                stroke="#FBF5EE"
                strokeOpacity="0.28"
                strokeWidth="2.4"
                strokeLinecap="round"
              />

              <circle
                cx="110"
                cy="110"
                r="76"
                fill="url(#roseWaxInner)"
                stroke="#F3C6D3"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              <circle
                cx="110"
                cy="110"
                r="67"
                fill="none"
                stroke="url(#champagneFoil)"
                strokeOpacity="0.62"
                strokeWidth="0.9"
                strokeDasharray="2 4"
              />
              <circle
                cx="110"
                cy="110"
                r="58"
                fill="none"
                stroke="url(#champagneFoil)"
                strokeOpacity="0.35"
                strokeWidth="0.75"
              />

              <text
                x="110"
                y="112"
                textAnchor="middle"
                fill="url(#champagneFoil)"
                fontFamily="'Rosarivo', Georgia, serif"
                fontSize="62"
                fontWeight="600"
                letterSpacing="2"
              >
                B
              </text>
              <line
                x1="76"
                y1="126"
                x2="144"
                y2="126"
                stroke="url(#champagneFoil)"
                strokeOpacity="0.75"
                strokeWidth="1"
              />
              <text
                x="110"
                y="147"
                textAnchor="middle"
                fill="url(#champagneFoil)"
                fontFamily="'Lora', Georgia, serif"
                fontSize="12.5"
                fontWeight="600"
                letterSpacing="3.5"
              >
                25.12
              </text>

              {/* Hairline fracture seams appear as wax begins to lift */}
              {peel > 0.04 ? (
                <g
                  stroke="#360916"
                  strokeOpacity={Math.min(0.75, peel * 1.8)}
                  strokeWidth="1.15"
                  fill="none"
                >
                  <path d="M54,174 L74,158 L92,165" />
                  <path d="M164,170 L145,154 L132,162" />
                </g>
              ) : null}
            </svg>

            {/* 3. Dynamic Cast Shadow Beneath the Lifted Wax Crease */}
            {peel > 0.01 && peel < 0.99 ? (
              <div
                className="act0-wax-crease-shadow"
                aria-hidden="true"
                style={{
                  top: `${keepPct}%`,
                  height: `${Math.min(36, 8 + peel * 32)}px`,
                  opacity: Math.min(0.85, 0.25 + peel * 0.9),
                }}
              />
            ) : null}

            {/* 4. Curled Matte Underside Flap Flipping Upward Across the Peel Line */}
            {peel > 0.01 ? (
              <svg
                className="act0-wax-back-flap"
                viewBox="0 0 220 220"
                aria-hidden="true"
                style={{
                  clipPath: `inset(${keepPct}% 0 0 0)`,
                  transformOrigin: `50% ${keepPct}%`,
                  transform: `perspective(680px) scaleY(${-(0.84 + peel * 0.14)}) rotateX(${12 - peel * 10}deg)`,
                }}
              >
                <defs>
                  <linearGradient id="waxUndersideGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#7C1D3A" />
                    <stop offset="35%" stopColor="#561126" />
                    <stop offset="100%" stopColor="#3B0A19" />
                  </linearGradient>
                </defs>
                <path
                  d={WAX_PATH}
                  fill="url(#waxUndersideGrad)"
                  stroke="rgba(243, 198, 211, 0.28)"
                  strokeWidth="1.1"
                />
                {/* Inverted embossed impression on the underside of the wax */}
                <circle
                  cx="110"
                  cy="110"
                  r="72"
                  fill="none"
                  stroke="rgba(243, 198, 211, 0.12)"
                  strokeWidth="1.5"
                />
                <circle
                  cx="110"
                  cy="110"
                  r="56"
                  fill="none"
                  stroke="rgba(30, 5, 13, 0.4)"
                  strokeWidth="1"
                />
              </svg>
            ) : null}

            {/* Subtle curled wax lip cue before interaction */}
            {peel < 0.05 ? (
              <span className="act0-peel-lip font-meta" aria-hidden="true">
                PULL UP OR TAP
              </span>
            ) : null}
          </div>

          <p className="act0-seal-hint font-handwritten">
            {peelHint
              ? 'Pull up a bit more to peel the wax off — or just tap it once.'
              : isDraggingSeal
                ? peel > 0.45
                  ? 'Almost off — keep pulling…'
                  : 'Peeling the wax off the paper…'
                : 'Move your light around, then drag up from the wax edge (or tap once) to peel it open.'}
          </p>
        </div>

        {showLightFlood ? (
          <div className="act0-light-flood" aria-hidden="true">
            <div className="act0-light-flood__bloom" />
          </div>
        ) : null}
      </section>
    );
  }

  const displayPct =
    progress >= 95 ? progress.toFixed(1) : String(Math.round(progress));
  const holdFactor = Number((Math.min(100, progress) / 100).toFixed(3));
  const ringCircumference = 628.3;
  const ringDashOffset = ringCircumference * (1 - holdFactor);

  const getHoldPrompt = () => {
    if (stallReason) return 'Stalled at 99.4% — Access Granted';
    if (!isHolding) return 'Patience Test — Press & Hold to Verify';
    if (progress < 48) return 'Holding… okay, nice and calm…';
    if (progress < 81) return 'Wait… why is it slowing down…';
    if (progress < 96.2) return 'Come on, almost there… keep holding…';
    return 'Trying to finish… stuck right at 99%…';
  };

  return (
    <section
      ref={stageRef}
      className={[
        'act0-stage',
        isHolding ? 'is-holding-world' : '',
        stallReason ? 'is-cleared-world' : '',
        isEnteringPortal ? 'is-entering-portal' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ '--hold-p': holdFactor } as React.CSSProperties}
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
      aria-label="Classified Identity Clearance"
    >
      {/* Dreamy Atmospheric Threshold Backdrop */}
      <div className="act0-world-backdrop" aria-hidden="true">
        <div className="act0-aurora act0-aurora--rose" />
        <div className="act0-aurora act0-aurora--lavender" />
        <div className="act0-pointer-halo" />

        {/* Orbital Threshold Geometry reacting subtly to hold & cursor parallax */}
        <svg className="act0-threshold-orbit" viewBox="0 0 240 240">
          <circle
            cx="120"
            cy="120"
            r="112"
            fill="none"
            stroke="rgba(243, 198, 211, 0.12)"
            strokeWidth="0.7"
            strokeDasharray="3 6"
          />
          <circle
            cx="120"
            cy="120"
            r="100"
            fill="none"
            stroke="rgba(243, 198, 211, 0.18)"
            strokeWidth="0.6"
          />
          <circle
            cx="120"
            cy="120"
            r="100"
            fill="none"
            stroke="rgba(243, 198, 211, 0.65)"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringDashOffset}
            transform="rotate(-90 120 120)"
          />
        </svg>

        <div className="act0-dust-field">
          {THRESHOLD_MOTES.map((mote, index) => (
            <span
              key={index}
              className="act0-dust-mote"
              style={
                {
                  left: mote.left,
                  top: mote.top,
                  width: `${mote.size}px`,
                  height: `${mote.size}px`,
                  animationDelay: mote.delay,
                  animationDuration: mote.duration,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>

      <div className="act0-broadsheet-frame">
        <div className="act0-broadsheet">
          <span className="act0-corner act0-corner--tl" aria-hidden="true" />
          <span className="act0-corner act0-corner--tr" aria-hidden="true" />
          <span className="act0-corner act0-corner--bl" aria-hidden="true" />
          <span className="act0-corner act0-corner--br" aria-hidden="true" />

        <div className="act0-folio-strip font-meta">
          <span>THE BHONDU EDIT • VOL. 25.12 • DEC 25, 2026</span>
          <span className="act0-classified-mark">
            <ShieldAlert size={13} aria-hidden="true" />
            {stallReason ? 'CLEARANCE GRANTED' : 'THRESHOLD CHECK'}
          </span>
        </div>

        <div className="editorial-split-head editorial-split-head--compact">
          <div>
            <h1 className="act0-title font-editorial">
              Hold on — let&apos;s make sure it&apos;s actually Bhondu.
            </h1>

            <p className="act0-threshold-whisper font-handwritten">
              Step past the threshold &mdash; only one person knows this key.
            </p>
          </div>
          <Padlock
            play
            intensity={0.6}
            theme="light"
            label="Interactive threshold padlock"
            className="hairline-figure hairline-figure--compact"
          />
        </div>

        <dl className="act0-ledger">
          <div className="act0-ledger-row act0-ledger-row--1">
            <dt className="act0-ledger-key font-meta">Subject</dt>
            <dd className="act0-ledger-val act0-ledger-val--display font-editorial">
              Bhondu
            </dd>
          </div>

          <div className="act0-ledger-row act0-ledger-row--2">
            <dt className="act0-ledger-key font-meta">Also Answers To</dt>
            <dd className="act0-ledger-val">
              <span className="act0-aliases-inline font-literary">
                <span className="act0-alias-chip">Chhota Momo</span>
                <span className="act0-alias-chip">Noel</span>
              </span>
            </dd>
          </div>

          <div className="act0-ledger-row act0-ledger-row--3">
            <dt className="act0-ledger-key font-meta">Birthday</dt>
            <dd className="act0-ledger-val font-literary">December 25, 2026</dd>
          </div>

          <div className="act0-ledger-row act0-ledger-row--4">
            <dt className="act0-ledger-key font-meta">Issue</dt>
            <dd
              className="act0-ledger-val font-meta"
              style={{ fontSize: '0.92rem', letterSpacing: '0.1em' }}
            >
              VOL-25.12
            </dd>
          </div>

          <div className="act0-ledger-row act0-ledger-row--5">
            <dt className="act0-ledger-key font-meta">Status</dt>
            <dd className="act0-ledger-val font-literary">
              {stallReason
                ? 'Confirmed (Zero Patience Detected)'
                : 'Waiting on your patience'}
            </dd>
          </div>
        </dl>

        <div className="act0-verify-section">
          <p className="act0-verify-copy font-literary">
            Before I let you open <strong>THE BHONDU EDIT</strong>, prove you
            can actually sit still and not rush straight to the surprises. Hold
            the bar down until it hits 100%.
          </p>

          <button
            type="button"
            className={[
              'act0-press-bar',
              isHolding ? 'is-holding' : '',
              stallReason ? 'is-glitched is-cleared' : '',
              progress >= 96 && isHolding ? 'is-straining' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onPointerDown={startHold}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            aria-label="Patience Verification: hold to verify"
            disabled={stallReason !== null || isEnteringPortal}
          >
            <span
              className="act0-press-fill"
              style={{ width: `${progress}%` }}
              aria-hidden="true"
            />
            <span className="act0-press-ticks" aria-hidden="true">
              <span style={{ left: '25%' }} />
              <span style={{ left: '50%' }} />
              <span style={{ left: '75%' }} />
              <span style={{ left: '99%' }} />
            </span>
            <span className="act0-press-label font-meta">
              <Fingerprint size={17} aria-hidden="true" />
              {getHoldPrompt()}
            </span>
            <span className="act0-press-pct font-meta" aria-live="polite">
              {displayPct}% / 100%
            </span>
          </button>

          {progress >= 50 && !stallReason ? (
            <p className="act0-slowdown-note font-handwritten">
              Wait… why did it slow down halfway through?
            </p>
          ) : null}

          {earlyReleaseHint && !stallReason ? (
            <p className="act0-slowdown-note font-handwritten">
              Arrey, let go already? Keep holding and wait for 100%.
            </p>
          ) : null}

          {stallReason ? (
            <div className="act0-verdict-slip" role="status">
              <div className="act0-verdict-body">
                <span className="act0-verdict-stamp font-meta">
                  CLEARED &bull; 99.4%
                </span>
                <span className="act0-verdict-text font-literary">
                  {stallReason === 'released'
                    ? `Let go at ${displayPct}% — too impatient, definitely Bhondu. Access Granted.`
                    : 'Stuck at 99.4% — too impatient, definitely Bhondu. Access Granted.'}
                </span>
              </div>
              <button
                type="button"
                className="act0-proceed-btn font-meta"
                onClick={goToSealStep}
                disabled={isEnteringPortal}
              >
                {isEnteringPortal ? 'Opening Threshold…' : 'Enter the Secret Chamber'}
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
        </div>
      </div>

      {/* Expanding Doorway / Portal Veil Transition into the Seal Chamber */}
      {isEnteringPortal ? (
        <div className="act0-portal-veil" aria-hidden="true">
          <div className="act0-portal-backdrop" />
          <div className="act0-portal-iris" />
          <div className="act0-portal-ring act0-portal-ring--outer" />
          <div className="act0-portal-ring act0-portal-ring--inner" />
        </div>
      ) : null}
    </section>
  );
}
