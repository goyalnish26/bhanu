import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Flame,
  Heart,
  Mic,
  MicOff,
  RotateCcw,
  Star,
  Wind,
} from 'lucide-react';
import { MEDIA_SLOTS } from '../../config/mediaManifest';
import PlaceholderSlot from '../PlaceholderSlot';
import ScrollMotionSection from '../ScrollMotionSection';
import { useEditorial } from '../../context/EditorialContext';
import {
  useElementScrollProgress,
  usePointerParallax,
} from '../../hooks/useScrollProgress';
import HeartFinaleOverlay from '../HeartFinaleOverlay';
import '../../styles/acts45.css';

type MicStatus = 'idle' | 'requesting' | 'listening' | 'denied' | 'unsupported';

interface CandleSpec {
  id: number;
  x: number;
  y: number;
  height: number;
  stripeColor: string;
  flameClass: string;
}

const CANDLES: CandleSpec[] = [
  { id: 1, x: 132, y: 108, height: 42, stripeColor: '#B83B5E', flameClass: '' },
  {
    id: 2,
    x: 159,
    y: 102,
    height: 46,
    stripeColor: '#F3C6D3',
    flameClass: 'act4-flame-group--2',
  },
  {
    id: 3,
    x: 190,
    y: 98,
    height: 50,
    stripeColor: '#B83B5E',
    flameClass: 'act4-flame-group--3',
  },
  {
    id: 4,
    x: 221,
    y: 102,
    height: 46,
    stripeColor: '#F3C6D3',
    flameClass: 'act4-flame-group--4',
  },
  {
    id: 5,
    x: 248,
    y: 108,
    height: 42,
    stripeColor: '#B83B5E',
    flameClass: 'act4-flame-group--5',
  },
];

const BLOW_THRESHOLD = 58;
const SUSTAINED_MS_REQUIRED = 360;

export default function Act4BirthdayRoom() {
  const {
    stats,
    markCandlesBlown,
    setCurrentAct,
    showToast,
    isPlaying,
    setIsPlaying,
  } = useEditorial();

  const [blownOut, setBlownOut] = useState<boolean>(stats.candlesBlown);
  const [micStatus, setMicStatus] = useState<MicStatus>('idle');
  const [breathLevel, setBreathLevel] = useState<number>(0);
  const [cakeBreeze, setCakeBreeze] = useState<boolean>(false);
  const [showHeartOverlay, setShowHeartOverlay] = useState<boolean>(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const blowStartRef = useRef<number | null>(null);
  const blownRef = useRef<boolean>(stats.candlesBlown);
  const mountedRef = useRef<boolean>(true);
  const pausedMusicForMicRef = useRef<boolean>(false);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const listenStartRef = useRef<number>(0);
  const heartTimerRef = useRef<number | null>(null);
  const cakeStageRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);

  useElementScrollProgress(headerRef, { start: 0.96, end: 0.25 });
  useElementScrollProgress(cakeStageRef, { start: 0.96, end: 0.25 });
  usePointerParallax(cakeStageRef);
  useElementScrollProgress(controlsRef, { start: 0.96, end: 0.25 });

  useEffect(() => {
    blownRef.current = blownOut;
  }, [blownOut]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const resumeMusicIfPausedForMic = useCallback(() => {
    if (pausedMusicForMicRef.current) {
      pausedMusicForMicRef.current = false;
      setIsPlaying(true);
    }
  }, [setIsPlaying]);

  const stopMicrophone = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    blowStartRef.current = null;
    setBreathLevel(0);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopMicrophone();
      resumeMusicIfPausedForMic();
      if (heartTimerRef.current !== null) {
        window.clearTimeout(heartTimerRef.current);
      }
    };
  }, [resumeMusicIfPausedForMic, stopMicrophone]);

  const launchMidnightRoseConfetti = useCallback(() => {
    const palette = ['#F3C6D3', '#B83B5E', '#FBF5EE', '#E6B88A', '#9E2A4B'];
    try {
      confetti({
        particleCount: 50,
        angle: 62,
        spread: 56,
        origin: { x: 0.16, y: 0.65 },
        colors: palette,
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: 50,
        angle: 118,
        spread: 56,
        origin: { x: 0.84, y: 0.65 },
        colors: palette,
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: 36,
        spread: 72,
        origin: { x: 0.5, y: 0.45 },
        colors: palette,
        scalar: 0.9,
        disableForReducedMotion: true,
      });
    } catch {
      // Confetti canvas fallback silently ignored if unavailable
    }
  }, []);

  const triggerBlowOut = useCallback(
    (source: 'mic' | 'button') => {
      if (blownRef.current) return;
      blownRef.current = true;
      setBlownOut(true);
      markCandlesBlown();
      stopMicrophone();
      setMicStatus((prev) => (prev === 'listening' ? 'idle' : prev));
      launchMidnightRoseConfetti();
      showToast(
        source === 'mic'
          ? 'Detected your wish. Happy Birthday, Bhondu.'
          : 'Wish sealed under midnight rose candlelight.',
      );

      if (heartTimerRef.current !== null) {
        window.clearTimeout(heartTimerRef.current);
      }
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reducedMotion) {
        // Launch right after the 2.6s candle smoke + confetti animation settles
        heartTimerRef.current = window.setTimeout(() => {
          setShowHeartOverlay(true);
          heartTimerRef.current = null;
        }, 2950);
      } else {
        // No heart overlay in reduced motion — resume right after wish settles
        heartTimerRef.current = window.setTimeout(() => {
          resumeMusicIfPausedForMic();
          heartTimerRef.current = null;
        }, 1200);
      }
    },
    [
      launchMidnightRoseConfetti,
      markCandlesBlown,
      resumeMusicIfPausedForMic,
      showToast,
      stopMicrophone,
    ],
  );

  const startMicrophone = useCallback(async () => {
    if (blownRef.current) return;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setMicStatus('unsupported');
      showToast('Mic nhi chal rha yaha, niche wala button daba de.');
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioCtx) {
      setMicStatus('unsupported');
      return;
    }

    setMicStatus('requesting');
    if (isPlayingRef.current) {
      pausedMusicForMicRef.current = true;
      setIsPlaying(false);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      if (!mountedRef.current || blownRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      if (!mountedRef.current || blownRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        void audioCtx.close().catch(() => {});
        return;
      }

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.65;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      streamRef.current = stream;
      audioCtxRef.current = audioCtx;
      listenStartRef.current = performance.now();
      setMicStatus('listening');

      const bins = new Uint8Array(analyser.frequencyBinCount);

      const sampleBreath = () => {
        if (!mountedRef.current || blownRef.current || !audioCtxRef.current) return;

        analyser.getByteFrequencyData(bins);

        let lowMidSum = 0;
        const lowMidCount = Math.min(46, bins.length - 2);
        for (let i = 2; i < 2 + lowMidCount; i += 1) {
          lowMidSum += bins[i];
        }
        const avgEnergy = lowMidCount > 0 ? lowMidSum / lowMidCount : 0;
        const normalized = Math.min(100, Math.round((avgEnergy / 130) * 100));

        setBreathLevel((prev) => Math.round(prev * 0.45 + normalized * 0.55));

        const now = performance.now();
        // Brief grace window so speaker tail after pausing doesn't trigger instant blowout
        if (now - listenStartRef.current >= 350 && normalized >= BLOW_THRESHOLD) {
          if (blowStartRef.current === null) {
            blowStartRef.current = now;
          } else if (now - blowStartRef.current >= SUSTAINED_MS_REQUIRED) {
            triggerBlowOut('mic');
            return;
          }
        } else {
          blowStartRef.current = null;
        }

        rafRef.current = window.requestAnimationFrame(sampleBreath);
      };

      rafRef.current = window.requestAnimationFrame(sampleBreath);
    } catch {
      stopMicrophone();
      if (!blownRef.current) {
        resumeMusicIfPausedForMic();
      }
      if (!mountedRef.current) return;
      setMicStatus('denied');
      showToast(
        'Mic permission not granted — use "Make a Wish & Blow Out Candles" anytime.',
      );
    }
  }, [resumeMusicIfPausedForMic, setIsPlaying, showToast, stopMicrophone, triggerBlowOut]);

  const handleRelight = () => {
    if (heartTimerRef.current !== null) {
      window.clearTimeout(heartTimerRef.current);
      heartTimerRef.current = null;
    }
    setShowHeartOverlay(false);
    resumeMusicIfPausedForMic();
    blownRef.current = false;
    setBlownOut(false);
    setBreathLevel(0);
    blowStartRef.current = null;
  };

  const flameTiltDeg =
    micStatus === 'listening'
      ? (breathLevel / 100) * 14
      : cakeBreeze
        ? 9
        : 0;

  return (
    <section className="ed-sheet" aria-labelledby="act4-heading">
      <div className="ed-folio-bar">
        <span>THE BIRTHDAY ROOM</span>
        <span>VOL. 25.12 &bull; DECEMBER 25, 2026</span>
      </div>

      <header ref={headerRef} className="act45-header act45-header--scroll">
        <div className="act45-watermark font-editorial" aria-hidden="true">
          IV
        </div>
        <h1 id="act4-heading" className="act45-title font-editorial">
          Make a Wish, Bhondu
        </h1>
        <p className="act45-subtitle font-literary">
          December 25 is completely yours. Take a breath, make a proper wish, and
          blow toward your laptop mic — or just tap the button below.
        </p>
        <p className="act45-margin-note font-handwritten">
          &ldquo;Happy birthday, Chhota Momo.&rdquo;
        </p>
      </header>

      <div className="act4-stage">
        {/* Left: Open Atmospheric Midnight-Rose Cake Altar */}
        <div
          ref={cakeStageRef}
          className={`act4-cake-stage act4-cake-stage--scroll ${
            blownOut ? 'is-extinguished' : ''
          }`}
          onMouseEnter={() => setCakeBreeze(true)}
          onMouseLeave={() => setCakeBreeze(false)}
          data-testid="birthday-cake-card"
        >
          {!blownOut ? (
            <div className="act4-embers" aria-hidden="true">
              {Array.from({ length: 10 }).map((_, idx) => (
                <span key={idx} />
              ))}
            </div>
          ) : (
            <div className="act4-celebrate-accents" aria-hidden="true">
              <span className="act4-float-badge act4-float-badge--1">
                <Heart size={13} fill="currentColor" />
              </span>
              <span className="act4-float-badge act4-float-badge--2">
                <Star size={14} />
              </span>
              <span className="act4-float-badge act4-float-badge--3">
                <Star size={13} fill="currentColor" />
              </span>
              <span className="act4-float-badge act4-float-badge--4">
                <Heart size={11} fill="currentColor" />
              </span>
              <span className="act4-float-badge act4-float-badge--5">
                <Heart size={13} />
              </span>
              <span className="act4-float-badge act4-float-badge--6">
                <Star size={12} fill="currentColor" />
              </span>
            </div>
          )}
          <svg
            className="act4-cake-svg"
            viewBox="0 0 380 340"
            role="img"
            aria-label={
              blownOut
                ? 'Architectural two-tier birthday cake with extinguished candles and rising smoke wisps'
                : 'Architectural two-tier birthday cake with five lit flickering candles'
            }
          >
            <defs>
              <radialGradient id="cakeAmbientGlow" cx="50%" cy="32%" r="48%">
                <stop offset="0%" stopColor="#F3C6D3" stopOpacity="0.34" />
                <stop offset="48%" stopColor="#B83B5E" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#160D14" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="flameHaloGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FBF5EE" stopOpacity="0.82" />
                <stop offset="55%" stopColor="#B83B5E" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#B83B5E" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="cakeTierBottom" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B1A2C" />
                <stop offset="100%" stopColor="#23121D" />
              </linearGradient>
              <linearGradient id="cakeTierTop" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4A2036" />
                <stop offset="100%" stopColor="#2B1422" />
              </linearGradient>
              <linearGradient id="standRose" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#B88E9B" />
                <stop offset="50%" stopColor="#F3C6D3" />
                <stop offset="100%" stopColor="#B88E9B" />
              </linearGradient>
            </defs>

            {!blownOut ? (
              <circle
                cx="190"
                cy="115"
                r="142"
                fill="url(#cakeAmbientGlow)"
                className="act4-halo"
              />
            ) : null}

            {/* Pedestal shadow */}
            <ellipse
              cx="190"
              cy="315"
              rx="105"
              ry="11"
              fill="rgba(0, 0, 0, 0.36)"
            />

            {/* Cake Pedestal Stand */}
            <path
              d="M170 278 L210 278 L224 307 L156 307 Z"
              fill="url(#standRose)"
            />
            <ellipse cx="190" cy="308" rx="64" ry="7" fill="#D5A6B4" />
            <ellipse cx="190" cy="274" rx="134" ry="15" fill="url(#standRose)" />
            <ellipse cx="190" cy="271" rx="128" ry="11" fill="#FBF5EE" />

            {/* Bottom Cake Tier */}
            <rect
              x="76"
              y="202"
              width="228"
              height="68"
              rx="4"
              fill="url(#cakeTierBottom)"
              stroke="#F3C6D3"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
            <path
              d="M76 212 Q94 230 112 214 Q130 234 148 214 Q168 232 188 214 Q210 234 232 214 Q252 232 272 214 Q290 226 304 212 L304 202 L76 202 Z"
              fill="#FBF5EE"
            />
            <path
              d="M84 247 Q110 260 136 247 Q163 260 190 247 Q217 260 244 247 Q270 260 296 247"
              fill="none"
              stroke="#B83B5E"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {[110, 163, 217, 270].map((dotX) => (
              <circle
                key={dotX}
                cx={dotX}
                cy="255"
                r="2.8"
                fill="#F3C6D3"
              />
            ))}

            {/* Top Cake Tier */}
            <rect
              x="108"
              y="142"
              width="164"
              height="60"
              rx="3"
              fill="url(#cakeTierTop)"
              stroke="#F3C6D3"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
            <path
              d="M108 151 Q124 167 140 153 Q158 170 176 153 Q194 171 212 153 Q232 169 250 153 Q263 162 272 151 L272 142 L108 142 Z"
              fill="#FBF5EE"
            />
            {/* Cute frosting berries & twinkling sugar stars */}
            {[122, 152, 228, 258].map((berryX, idx) => (
              <circle
                key={berryX}
                cx={berryX}
                cy="141"
                r="4"
                fill={idx % 2 === 0 ? '#A61C46' : '#F7C8D8'}
                className={`act4-sugar-berry ${idx % 2 === 1 ? 'is-alt' : ''}`}
              />
            ))}
            {/* Cute floating sparkle stars around cake */}
            <path
              d="M72 132 L74.5 138.5 L81 141 L74.5 143.5 L72 150 L69.5 143.5 L63 141 L69.5 138.5 Z"
              fill="#F7C8D8"
              className="act4-sugar-star act4-sugar-star--1"
            />
            <path
              d="M308 124 L310 129.5 L315.5 131.5 L310 133.5 L308 139 L306 133.5 L300.5 131.5 L306 129.5 Z"
              fill="#E6B88A"
              className="act4-sugar-star act4-sugar-star--2"
            />
            {/* Editorial 25.12 plaque */}
            <rect
              x="160"
              y="170"
              width="60"
              height="22"
              rx="1"
              fill="#160D14"
              stroke="#F3C6D3"
              strokeOpacity="0.65"
              strokeWidth="1"
            />
            <text
              x="190"
              y="185"
              textAnchor="middle"
              fill="#FBF5EE"
              fontSize="11"
              fontWeight="700"
              fontFamily="'Rosarivo', Georgia, serif"
              letterSpacing="1.4"
            >
              25.12
            </text>

            {/* Candles + Flames / Smoke Wisps */}
            {CANDLES.map((candle, idx) => {
              const wickTopY = candle.y - 7;
              return (
                <g key={candle.id}>
                  <rect
                    x={candle.x - 4.5}
                    y={candle.y}
                    width="9"
                    height={candle.height}
                    rx="1"
                    fill="#FBF5EE"
                    stroke="#F3C6D3"
                    strokeWidth="0.8"
                  />
                  <line
                    x1={candle.x - 4}
                    y1={candle.y + 10}
                    x2={candle.x + 4}
                    y2={candle.y + 16}
                    stroke={candle.stripeColor}
                    strokeWidth="2.2"
                  />
                  <line
                    x1={candle.x - 4}
                    y1={candle.y + 22}
                    x2={candle.x + 4}
                    y2={candle.y + 28}
                    stroke={candle.stripeColor}
                    strokeWidth="2.2"
                  />
                  <line
                    x1={candle.x}
                    y1={candle.y}
                    x2={candle.x}
                    y2={wickTopY}
                    stroke="#F3C6D3"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />

                  {!blownOut ? (
                    <g
                      transform={`rotate(${flameTiltDeg} ${candle.x} ${wickTopY})`}
                    >
                      <circle
                        cx={candle.x}
                        cy={wickTopY - 12}
                        r="21"
                        fill="url(#flameHaloGrad)"
                        className="act4-halo"
                      />
                      <g
                        className={`act4-flame-group ${candle.flameClass}`}
                        style={{
                          transformOrigin: `${candle.x}px ${wickTopY}px`,
                        }}
                      >
                        <path
                          d={`M ${candle.x} ${wickTopY - 26} C ${candle.x + 8.5} ${wickTopY - 14}, ${candle.x + 7.5} ${wickTopY - 2}, ${candle.x} ${wickTopY} C ${candle.x - 7.5} ${wickTopY - 2}, ${candle.x - 8.5} ${wickTopY - 14}, ${candle.x} ${wickTopY - 26} Z`}
                          fill="#E69578"
                        />
                        <path
                          d={`M ${candle.x} ${wickTopY - 20} C ${candle.x + 5.5} ${wickTopY - 11}, ${candle.x + 4.5} ${wickTopY - 2}, ${candle.x} ${wickTopY} C ${candle.x - 4.5} ${wickTopY - 2}, ${candle.x - 5.5} ${wickTopY - 11}, ${candle.x} ${wickTopY - 20} Z`}
                          fill="#F3C6D3"
                        />
                        <ellipse
                          cx={candle.x}
                          cy={wickTopY - 6}
                          rx="2.1"
                          ry="4.8"
                          fill="#FBF5EE"
                        />
                      </g>
                    </g>
                  ) : (
                    <g>
                      <circle
                        cx={candle.x}
                        cy={wickTopY}
                        r="1.7"
                        fill="#B83B5E"
                        opacity="0.75"
                      />
                      <path
                        d={`M ${candle.x} ${wickTopY - 2} C ${candle.x - 6} ${wickTopY - 14}, ${candle.x + 7} ${wickTopY - 24}, ${candle.x - 2} ${wickTopY - 38}`}
                        fill="none"
                        stroke="#F3C6D3"
                        strokeOpacity="0.65"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        className={`act4-smoke ${
                          idx % 3 === 1
                            ? 'act4-smoke--delay-1'
                            : idx % 3 === 2
                              ? 'act4-smoke--delay-2'
                              : ''
                        }`}
                      />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          <p className="act4-cake-caption font-handwritten">
            {blownOut
              ? '5 candles bujh gayi, teri wish lock ho gayi h.'
              : 'Vol. 25.12 ke liye 5 candles jal rahi h.'}
          </p>
        </div>

        {/* Right: Editorial Wish & Mic Blow Column */}
        <div ref={controlsRef} className="act4-controls-col act4-controls-col--scroll">
          {!blownOut ? (
            <>
              <h2 className="act4-wish-title font-editorial">
                now blow the candles honeyy
              </h2>
              <p className="act4-wish-desc font-literary">
                Mic on kar aur laptop ki taraf phoonk maar. Bar mark cross krte hi
                candles bujh jayengi. Ya seedha niche wala button daba de.
              </p>

              {/* Minimal Hairline Breath Meter */}
              <div className="act4-meter-box">
                <div className="act4-meter-head font-meta">
                  <span className="act4-meter-label">
                    <Wind size={13} aria-hidden="true" />
                    Breath Meter
                  </span>
                  <span className="act4-meter-status">
                    {micStatus === 'listening'
                      ? `${breathLevel}% • Blow steady`
                      : micStatus === 'requesting'
                        ? 'Asking mic...'
                        : micStatus === 'denied'
                          ? 'Mic blocked'
                          : micStatus === 'unsupported'
                            ? 'Mic unavailable'
                            : 'Mic standby'}
                  </span>
                </div>

                <div
                  className="act4-meter-track"
                  role="progressbar"
                  aria-label="Microphone breath level"
                  aria-valuenow={breathLevel}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="act4-meter-fill"
                    style={{ width: `${breathLevel}%` }}
                  />
                  <span
                    className="act4-meter-threshold"
                    title="Blow threshold"
                  />
                </div>

                <p className="act4-meter-hint font-literary">
                  {micStatus === 'listening'
                    ? 'Keep blowing past the tick mark for a half-second to extinguish the flames.'
                    : micStatus === 'denied' || micStatus === 'unsupported'
                      ? 'Microphone permission was unavailable — tap "Make a Wish & Blow Out Candles" below.'
                      : 'Blow gently across your laptop mic, or seal your wish directly below.'}
                </p>
              </div>

              <div className="act4-actions">
                {micStatus !== 'listening' ? (
                  <button
                    type="button"
                    className="ed-btn ed-btn--ghost"
                    onClick={startMicrophone}
                    disabled={micStatus === 'requesting'}
                  >
                    <Mic size={15} aria-hidden="true" />
                    {micStatus === 'requesting'
                      ? 'Connecting Mic...'
                      : 'Use Mic to Blow'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="ed-btn ed-btn--ghost"
                    onClick={() => {
                      stopMicrophone();
                      resumeMusicIfPausedForMic();
                      setMicStatus('idle');
                    }}
                  >
                    <MicOff size={15} aria-hidden="true" />
                    Pause Microphone
                  </button>
                )}

                <button
                  type="button"
                  className="ed-btn"
                  onClick={() => triggerBlowOut('button')}
                  data-testid="blow-candles-fallback"
                >
                  <Flame size={15} aria-hidden="true" />
                  Make a Wish &amp; Blow Out Candles
                </button>
              </div>
            </>
          ) : (
            <div
              className="act4-celebration act4-celebration--pop"
              role="status"
              aria-live="polite"
              data-testid="act4-celebration-banner"
            >
              <span className="act4-celebration__folio font-meta">
                <Heart size={13} aria-hidden="true" />
                Chhota Momo&apos;s Wish Sealed
              </span>
              <h2 className="act4-celebration__title font-editorial">
                Happy Birthday, Bhondu.
              </h2>
              <p className="act4-wish-desc font-literary">
                happpppiiieeessttttt birrtthhdaayyyyy myyy babbyyyy , I love youuu sooo dammnnn
                much and im so happy that i met you , you are the best thing ever happened to me
                i swear 😭😭
              </p>
              <p className="act4-wish-desc font-literary" style={{ marginTop: '-0.35rem' }}>
                i don&apos;t ever wanna lose you sweetheart
              </p>

              <div className="act4-pop-pills" aria-hidden="true">
                <span className="act4-pop-pill act4-pop-pill--1 font-meta">
                  <Heart size={11} fill="currentColor" />
                  Happy Dance Queued
                </span>
                <span className="act4-pop-pill act4-pop-pill--2 font-meta">
                  <Flame size={11} />
                  Extra-Spicy Chutney Approved
                </span>
                <span className="act4-pop-pill act4-pop-pill--3 font-meta">
                  <Star size={11} fill="currentColor" />
                  Dec 25 Official
                </span>
              </div>

              <p className="act4-celebration__note font-handwritten">
                &ldquo;Extra spicy chutney, endless coffee aur sabse happy saal tera.&rdquo;
              </p>

              <div className="act4-celebration__actions">
                <button
                  type="button"
                  className="ed-btn"
                  onClick={() => setCurrentAct(5)}
                  data-testid="cta-to-act5"
                >
                  Continue to Act V — The Finale
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="ed-btn ed-btn--ghost"
                  onClick={() => setShowHeartOverlay(true)}
                  data-testid="replay-heart-btn"
                >
                  <Heart size={14} aria-hidden="true" />
                  Replay Heart Light
                </button>
                <button
                  type="button"
                  className="ed-btn ed-btn--ghost"
                  onClick={handleRelight}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Relight Candles
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Editorial Birthday Print Companion */}
      <ScrollMotionSection className="act4-portrait-strip" ariaLabel="Birthday Room Print">
        <PlaceholderSlot
          slotKey={MEDIA_SLOTS.birthdayBalloonsPhoto.key}
          kind="image"
          label={MEDIA_SLOTS.birthdayBalloonsPhoto.label}
          src={MEDIA_SLOTS.birthdayBalloonsPhoto.src}
          aspectRatio="3 / 4"
          objectPosition="center 22%"
          dark
          caption="Mere birthday p tu, bouquet aur mere dream sunglasses."
        />
        <div className="act4-portrait-strip__copy">
          <span className="ed-meta-label" style={{ color: '#F3C6D3' }}>
            My Birthday
          </span>
          <h3 className="font-editorial" style={{ margin: 0, fontSize: 'clamp(1.5rem, 2.8vw, 2.15rem)', color: '#FBF5EE' }}>
            The Day You Spoiled Me
          </h3>
          <p className="font-literary" style={{ margin: 0, fontSize: '0.98rem', lineHeight: 1.72, color: 'rgba(251, 245, 238, 0.82)', maxWidth: '48ch' }}>
            Poora din mere saath rahi tu mere birthday p. Balloons, bouquet, aur wahi sunglasses jo
            itne time se chahiye the. Honestly bohot special feel karwaya tha uss din, bhool hi nhi
            sakta.
          </p>
        </div>
      </ScrollMotionSection>

      {/* Editorial Party Mirror Strip — Dandiya & 307 Bakehouse */}
      <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Dandiya and 307 Bakehouse">
        <div className="ed-interlude__kicker font-meta">
          <span>DANDIYA &amp; 307 BAKEHOUSE</span>
          <span className="ed-interlude__note">Twinning ekdam hit, coffee ekdam crime.</span>
        </div>
        <div className="ed-interlude--trio">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveFestiveHug.key}
            kind="image"
            label={MEDIA_SLOTS.archiveFestiveHug.label}
            src={MEDIA_SLOTS.archiveFestiveHug.src}
            aspectRatio="3 / 4"
            objectPosition="center 20%"
            dark
            caption="Red outfit m poori goddess lag rhi thi tu. Poora Dandiya ghoorne k alawa kuch kiya nhi maine."
          />
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveFestiveMirror1.key}
            kind="image"
            label={MEDIA_SLOTS.archiveFestiveMirror1.label}
            src={MEDIA_SLOTS.archiveFestiveMirror1.src}
            aspectRatio="4 / 3"
            objectPosition="center 24%"
            dark
            caption="Twinning game on point (credits mujhe bhi thode bante h)."
          />
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveFestiveMirror2.key}
            kind="image"
            label={MEDIA_SLOTS.archiveFestiveMirror2.label}
            src={MEDIA_SLOTS.archiveFestiveMirror2.src}
            aspectRatio="4 / 3"
            objectPosition="center 24%"
            dark
            caption="Uske baad 307 Bakehouse ki itni bekaar coffee pee thi ki abhi tak regret hota h 😭 par din mast tha."
          />
        </div>
      </ScrollMotionSection>

      {/* Diwali Firecracker Chaos Reel */}
      <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Diwali Firecracker Chaos">
        <div className="ed-interlude__kicker font-meta">
          <span>DIWALI ARCHIVE</span>
          <span className="ed-interlude__note">Pure chaos, zero bravery.</span>
        </div>
        <div className="ed-interlude--feature-wide">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.diwaliPatakhaVideo.key}
            kind="video"
            label={MEDIA_SLOTS.diwaliPatakhaVideo.label}
            src={MEDIA_SLOTS.diwaliPatakhaVideo.src}
            portraitReel
            dark
            caption="Patakha phodte time tera full sprint bhaagna 😭 Olympics m jaana chahiye tha tujhe."
          />
          <div className="ed-interlude__copy">
            <span className="ed-meta-label" style={{ color: '#F3C6D3' }}>
              Diwali • Chaos Mode
            </span>
            <h3 className="ed-interlude__title" style={{ color: '#FBF5EE' }}>
              Run First, Check Later
            </h3>
            <p className="ed-interlude__body" style={{ color: 'rgba(251, 245, 238, 0.8)' }}>
              Aag lagne se pehle hi gayab ho jaati h tu. So chaotic, par dekh k itna mazaa aata h
              kyuki poori Diwali vibe yahi h.
            </p>
          </div>
        </div>
      </ScrollMotionSection>

      {showHeartOverlay ? (
        <HeartFinaleOverlay
          onComplete={() => {
            setShowHeartOverlay(false);
            resumeMusicIfPausedForMic();
          }}
        />
      ) : null}
    </section>
  );
}
