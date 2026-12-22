import { useEffect, useRef, useState } from 'react';

export type CursorShape = 'heart' | 'momo' | 'coffee' | 'burger';

const CAMEO_SHAPES: readonly Exclude<CursorShape, 'heart'>[] = [
  'momo',
  'coffee',
  'burger',
];

// 7.2s default heart + 1.45s cameo = ~83.2% default heart-with-dot state
const HEART_HOLD_MS = 7200;
const CAMEO_HOLD_MS = 1450;

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, textarea, select, label, summary, [data-interactive="true"]';

export default function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isInteractive, setIsInteractive] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [shape, setShape] = useState<CursorShape>('heart');

  const cursorRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ x: -100, y: -100 });
  const currentRef = useRef({ x: -100, y: -100 });
  const initializedRef = useRef(false);
  const cameoIdxRef = useRef(0);

  // Enable only on fine-pointer desktop/laptop devices
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const syncPointerSupport = () => setEnabled(pointerQuery.matches);
    syncPointerSupport();

    pointerQuery.addEventListener('change', syncPointerSupport);
    return () => pointerQuery.removeEventListener('change', syncPointerSupport);
  }, []);

  // Toggle root cursor-hiding class only when custom cursor is active
  useEffect(() => {
    if (!enabled) {
      document.documentElement.classList.remove('has-custom-cursor');
      return;
    }

    document.documentElement.classList.add('has-custom-cursor');
    return () => {
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, [enabled]);

  // Periodic shape cycle: mostly heart-with-dot (~83%), occasional momo/coffee/burger
  useEffect(() => {
    if (!enabled) {
      setShape('heart');
      return;
    }

    let phaseTimer = 0;
    let mounted = true;

    const scheduleHeartPhase = () => {
      if (!mounted) return;
      setShape('heart');
      phaseTimer = window.setTimeout(() => {
        if (!mounted) return;
        const nextCameo =
          CAMEO_SHAPES[cameoIdxRef.current % CAMEO_SHAPES.length];
        cameoIdxRef.current += 1;
        setShape(nextCameo);

        phaseTimer = window.setTimeout(() => {
          scheduleHeartPhase();
        }, CAMEO_HOLD_MS);
      }, HEART_HOLD_MS);
    };

    scheduleHeartPhase();

    return () => {
      mounted = false;
      window.clearTimeout(phaseTimer);
    };
  }, [enabled]);

  // Smooth RAF spring/lerp tracking + pointer state
  useEffect(() => {
    if (!enabled) return;

    const reducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let rafId = 0;

    const updateFrame = () => {
      const node = cursorRef.current;
      if (node && initializedRef.current) {
        const ease = reducedMotion ? 1 : 0.24;
        currentRef.current.x +=
          (targetRef.current.x - currentRef.current.x) * ease;
        currentRef.current.y +=
          (targetRef.current.y - currentRef.current.y) * ease;

        node.style.transform = `translate3d(${currentRef.current.x.toFixed(2)}px, ${currentRef.current.y.toFixed(2)}px, 0)`;
      }
      rafId = window.requestAnimationFrame(updateFrame);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') {
        return;
      }

      targetRef.current.x = event.clientX;
      targetRef.current.y = event.clientY;

      if (!initializedRef.current) {
        initializedRef.current = true;
        currentRef.current.x = event.clientX;
        currentRef.current.y = event.clientY;
      }

      setVisible(true);

      const target = event.target as Element | null;
      const hitInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
      setIsInteractive(hitInteractive);
    };

    const handlePointerDown = () => setIsPressed(true);
    const handlePointerUp = () => setIsPressed(false);
    const handlePointerLeave = () => {
      setVisible(false);
      setIsPressed(false);
      setIsInteractive(false);
    };

    rafId = window.requestAnimationFrame(updateFrame);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('blur', handlePointerLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.documentElement.removeEventListener(
        'mouseleave',
        handlePointerLeave,
      );
      window.removeEventListener('blur', handlePointerLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      className={`custom-cursor ${visible ? 'is-visible' : ''} ${
        isInteractive ? 'is-interactive' : ''
      } ${isPressed ? 'is-pressed' : ''}`}
      data-cursor-shape={shape}
      aria-hidden="true"
    >
      <div className="custom-cursor__inner">
        {/* Default: delicate heart outline with crisp center dot */}
        <svg
          className={`custom-cursor__glyph ${shape === 'heart' ? 'is-active' : ''}`}
          viewBox="0 0 32 32"
          fill="none"
        >
          <path
            d="M16 25.4C16 25.4 6.2 19.1 6.2 12.1C6.2 8.7 8.9 6.2 12.1 6.2C14.1 6.2 15.4 7.3 16 8.6C16.6 7.3 17.9 6.2 19.9 6.2C23.1 6.2 25.8 8.7 25.8 12.1C25.8 19.1 16 25.4 16 25.4Z"
            className="custom-cursor__heart-outline"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="16"
            cy="15.2"
            r="2.1"
            className="custom-cursor__center-dot"
          />
        </svg>

        {/* Occasional Cameo 1: Steamed Momo */}
        <svg
          className={`custom-cursor__glyph ${shape === 'momo' ? 'is-active' : ''}`}
          viewBox="0 0 32 32"
          fill="none"
        >
          <path
            d="M16 7.2C14.7 7.2 13.7 8 13.3 9C9.6 9.9 6.6 13.3 6.2 17.4C5.9 20.8 8.6 23.6 12.4 23.9C14.8 24.1 17.2 24.1 19.6 23.9C23.4 23.6 26.1 20.8 25.8 17.4C25.4 13.3 22.4 9.9 18.7 9C18.3 8 17.3 7.2 16 7.2Z"
            className="custom-cursor__food-fill"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M16 8.8V14.6M13.5 9.6L11.6 15.1M18.5 9.6L20.4 15.1"
            className="custom-cursor__food-detail"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          <circle cx="16" cy="18.2" r="1.45" className="custom-cursor__center-dot" />
        </svg>

        {/* Occasional Cameo 2: Coffee Cup */}
        <svg
          className={`custom-cursor__glyph ${shape === 'coffee' ? 'is-active' : ''}`}
          viewBox="0 0 32 32"
          fill="none"
        >
          <path
            d="M12.6 8.5C12.1 7.2 13.2 6.2 12.8 4.9M17.2 8.5C16.7 7.2 17.8 6.2 17.4 4.9"
            className="custom-cursor__food-detail"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M8.5 11.5H21.2V18.2C21.2 21.5 18.5 23.8 14.85 23.8C11.2 23.8 8.5 21.5 8.5 18.2V11.5Z"
            className="custom-cursor__food-fill"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M21.2 13.1H23.1C24.5 13.1 25.5 14.1 25.5 15.5C25.5 16.9 24.5 17.9 23.1 17.9H21.2"
            className="custom-cursor__food-detail"
            strokeWidth="1.65"
            strokeLinecap="round"
          />
          <path
            d="M7.2 25.4H22.5"
            className="custom-cursor__food-detail"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>

        {/* Occasional Cameo 3: Burger */}
        <svg
          className={`custom-cursor__glyph ${shape === 'burger' ? 'is-active' : ''}`}
          viewBox="0 0 32 32"
          fill="none"
        >
          <path
            d="M7.2 14.2C7.4 9.7 11.2 7.2 16 7.2C20.8 7.2 24.6 9.7 24.8 14.2H7.2Z"
            className="custom-cursor__food-fill"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="12.5" cy="10.7" r="0.85" className="custom-cursor__center-dot" />
          <circle cx="16.2" cy="9.9" r="0.85" className="custom-cursor__center-dot" />
          <circle cx="19.5" cy="11.1" r="0.85" className="custom-cursor__center-dot" />
          <path
            d="M6.4 16.6C7.6 15.8 8.8 17.2 10.1 16.6C11.4 16 12.6 17.2 13.9 16.6C15.2 16 16.6 17.2 17.9 16.6C19.2 16 20.5 17.2 21.8 16.6C23.1 16 24.4 17.2 25.6 16.6"
            className="custom-cursor__food-detail"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <rect
            x="6.8"
            y="18.3"
            width="18.4"
            height="2.7"
            rx="1.35"
            className="custom-cursor__food-accent"
            strokeWidth="1.5"
          />
          <path
            d="M7.8 22.3H24.2C24.2 24.1 22.8 25.2 20.6 25.2H11.4C9.2 25.2 7.8 24.1 7.8 22.3Z"
            className="custom-cursor__food-fill"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
