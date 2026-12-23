import { useEffect, useRef, type RefObject } from 'react';

interface ScrollProgressOptions {
  /** Viewport fraction (0 = bottom, 1 = top) where progress starts. Default 0.94. */
  start?: number;
  /** Viewport fraction where progress reaches 1. Default 0.28. */
  end?: number;
  /** Damping factor per frame (0.08..0.35). Higher = snappier, lower = silkier inertia. */
  damping?: number;
}

/**
 * Tracks an element's scroll progress through the viewport with smooth damped inertia
 * and writes `--scroll-p` (0..1), `--scroll-vp` (-1..1), and `--scroll-vel` (-1..1)
 * directly to CSS variables at 60fps with zero React re-renders.
 */
export function useElementScrollProgress<T extends HTMLElement>(
  ref: RefObject<T | null>,
  options: ScrollProgressOptions = {},
) {
  const start = options.start ?? 0.94;
  const end = options.end ?? 0.28;
  const damping = options.damping ?? 0.16;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      el.style.setProperty('--scroll-p', '1');
      el.style.setProperty('--scroll-vp', '0');
      el.style.setProperty('--scroll-vel', '0');
      return;
    }

    let rafId: number | null = null;
    let isNearViewport = true;
    let curP = -1;
    let curVp = 0;
    let curVel = 0;
    let targetP = 0;
    let targetVp = 0;
    let lastScrollY = window.scrollY;
    let lastTime = performance.now();
    let lastWrittenP = '';
    let lastWrittenVp = '';
    let lastWrittenVel = '';

    const writeIfChanged = (p: number, vp: number, vel: number) => {
      const sp = p.toFixed(3);
      const svp = vp.toFixed(3);
      const svel = vel === 0 ? '0' : vel.toFixed(3);
      if (sp !== lastWrittenP) {
        lastWrittenP = sp;
        el.style.setProperty('--scroll-p', sp);
      }
      if (svp !== lastWrittenVp) {
        lastWrittenVp = svp;
        el.style.setProperty('--scroll-vp', svp);
      }
      if (svel !== lastWrittenVel) {
        lastWrittenVel = svel;
        el.style.setProperty('--scroll-vel', svel);
      }
    };

    const readTargets = () => {
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || 900;

      const startY = vh * start;
      const endY = vh * end;
      const span = Math.max(1, startY - endY);
      const raw = (startY - rect.top) / span;
      targetP = Math.max(0, Math.min(1, raw));

      const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / (vh * 0.5);
      targetVp = Math.max(-1, Math.min(1, centerOffset));

      if (curP < 0) {
        curP = targetP;
        curVp = targetVp;
      }
    };

    const tick = (now: number) => {
      const node = ref.current;
      if (!node || !isNearViewport) {
        rafId = null;
        return;
      }

      readTargets();

      const dt = Math.max(8, Math.min(48, now - lastTime));
      lastTime = now;
      const sy = window.scrollY;
      const rawVel = ((sy - lastScrollY) / dt) * 16;
      lastScrollY = sy;
      const clampedVel = Math.max(-1, Math.min(1, rawVel / 42));

      const factor = 1 - Math.pow(1 - damping, dt / 16.67);
      curP += (targetP - curP) * factor;
      curVp += (targetVp - curVp) * factor;
      curVel += (clampedVel - curVel) * factor;

      writeIfChanged(curP, curVp, curVel);

      const settled =
        Math.abs(targetP - curP) < 0.001 &&
        Math.abs(targetVp - curVp) < 0.001 &&
        Math.abs(curVel) < 0.002;

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        curP = targetP;
        curVp = targetVp;
        curVel = 0;
        writeIfChanged(curP, curVp, 0);
        rafId = null;
      }
    };

    const schedule = () => {
      if (isNearViewport && rafId === null) {
        lastTime = performance.now();
        lastScrollY = window.scrollY;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    readTargets();
    writeIfChanged(targetP, targetVp, 0);

    // Sleep completely when far offscreen (eliminates layout thrashing across long Acts)
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isNearViewport = Boolean(entry?.isIntersecting);
          if (isNearViewport) schedule();
        },
        { rootMargin: '260px 0px' },
      );
      io.observe(el);
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      io?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [ref, start, end, damping]);
}

/**
 * Tracks a tall sticky-pinned scroll stage with damped silkiness (`--sticky-p`: 0..1, `--sticky-vel`: -1..1).
 */
export function useStickyScrollTrack<T extends HTMLElement>(
  ref: RefObject<T | null>,
  stickyTopPx = 60,
  damping = 0.14,
  onUpdate?: (p: number, vel: number) => void,
) {
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      el.style.setProperty('--sticky-p', '1');
      el.style.setProperty('--sticky-vel', '0');
      onUpdateRef.current?.(1, 0);
      return;
    }

    let rafId: number | null = null;
    let curP = -1;
    let curVel = 0;
    let targetP = 0;
    let lastScrollY = window.scrollY;
    let lastTime = performance.now();

    const readTarget = () => {
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const travel = Math.max(1, rect.height - (vh - stickyTopPx));
      const raw = (stickyTopPx - rect.top) / travel;
      targetP = Math.max(0, Math.min(1, raw));
      if (curP < 0) curP = targetP;
    };

    const tick = (now: number) => {
      const node = ref.current;
      if (!node) {
        rafId = null;
        return;
      }

      readTarget();

      const dt = Math.max(8, Math.min(48, now - lastTime));
      lastTime = now;
      const sy = window.scrollY;
      const rawVel = ((sy - lastScrollY) / dt) * 16;
      lastScrollY = sy;
      const clampedVel = Math.max(-1, Math.min(1, rawVel / 42));

      const factor = 1 - Math.pow(1 - damping, dt / 16.67);
      curP += (targetP - curP) * factor;
      curVel += (clampedVel - curVel) * factor;

      node.style.setProperty('--sticky-p', curP.toFixed(4));
      node.style.setProperty('--sticky-vel', curVel.toFixed(4));
      onUpdateRef.current?.(curP, curVel);

      const settled =
        Math.abs(targetP - curP) < 0.0005 && Math.abs(curVel) < 0.001;

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        curP = targetP;
        curVel = 0;
        node.style.setProperty('--sticky-p', curP.toFixed(4));
        node.style.setProperty('--sticky-vel', '0');
        onUpdateRef.current?.(curP, 0);
        rafId = null;
      }
    };

    const schedule = () => {
      if (rafId === null) {
        lastTime = performance.now();
        lastScrollY = window.scrollY;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    readTarget();
    el.style.setProperty('--sticky-p', targetP.toFixed(4));
    el.style.setProperty('--sticky-vel', '0');
    onUpdateRef.current?.(targetP, 0);

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [ref, stickyTopPx, damping]);
}

/**
 * Updates smoothed `--issue-progress` (0..1), `--page-scroll-vp` (-1..1),
 * and `--page-scroll-vel` (-1..1) on documentElement for the active Act page.
 */
export function useActScrollRibbon(activeKey: string | number, damping = 0.16) {
  useEffect(() => {
    const root = document.documentElement;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      root.style.setProperty('--issue-progress', '0');
      root.style.setProperty('--page-scroll-vp', '0');
      root.style.setProperty('--page-scroll-vel', '0');
      return;
    }

    let rafId: number | null = null;
    let curP = -1;
    let curVel = 0;
    let targetP = 0;
    let lastScrollY = window.scrollY;
    let lastTime = performance.now();

    const readTarget = () => {
      const vh = window.innerHeight || 900;
      const maxScroll = Math.max(1, root.scrollHeight - vh);
      targetP = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      if (curP < 0) curP = targetP;
    };

    const writeVars = (p: number, vel: number) => {
      const vp = (p - 0.5) * 2;
      root.style.setProperty('--issue-progress', p.toFixed(4));
      root.style.setProperty('--page-scroll-vp', vp.toFixed(4));
      root.style.setProperty('--page-scroll-vel', vel.toFixed(4));
    };

    const tick = (now: number) => {
      readTarget();
      const dt = Math.max(8, Math.min(48, now - lastTime));
      lastTime = now;
      const sy = window.scrollY;
      const rawVel = ((sy - lastScrollY) / dt) * 16;
      lastScrollY = sy;
      const clampedVel = Math.max(-1, Math.min(1, rawVel / 42));

      const factor = 1 - Math.pow(1 - damping, dt / 16.67);
      curP += (targetP - curP) * factor;
      curVel += (clampedVel - curVel) * factor;

      writeVars(curP, curVel);

      if (Math.abs(targetP - curP) < 0.0005 && Math.abs(curVel) < 0.001) {
        curP = targetP;
        curVel = 0;
        writeVars(curP, 0);
        rafId = null;
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (rafId === null) {
        lastTime = performance.now();
        lastScrollY = window.scrollY;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    readTarget();
    writeVars(targetP, 0);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [activeKey, damping]);
}

/**
 * Tracks pointer position relative to an element (`--ptr-x`, `--ptr-y` in -1..1)
 * with smooth damping on fine pointers; stays neutral on touch or reduced-motion.
 */
export function usePointerParallax<T extends HTMLElement>(
  ref: RefObject<T | null>,
  damping = 0.14,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
        window.matchMedia?.('(pointer: coarse)').matches);

    if (reduced) {
      el.style.setProperty('--ptr-x', '0');
      el.style.setProperty('--ptr-y', '0');
      return;
    }

    let rafId: number | null = null;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;

    const tick = () => {
      const node = ref.current;
      if (!node) {
        rafId = null;
        return;
      }

      curX += (targetX - curX) * damping;
      curY += (targetY - curY) * damping;
      node.style.setProperty('--ptr-x', curX.toFixed(4));
      node.style.setProperty('--ptr-y', curY.toFixed(4));

      if (Math.abs(targetX - curX) > 0.001 || Math.abs(targetY - curY) > 0.001) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        curX = targetX;
        curY = targetY;
        node.style.setProperty('--ptr-x', curX.toFixed(4));
        node.style.setProperty('--ptr-y', curY.toFixed(4));
        rafId = null;
      }
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    let cachedRect: DOMRect | null = null;
    const invalidateRect = () => {
      cachedRect = null;
    };

    const onMove = (e: PointerEvent) => {
      const node = ref.current;
      if (!node) return;
      if (!cachedRect) {
        cachedRect = node.getBoundingClientRect();
      }
      if (!cachedRect.width || !cachedRect.height) return;
      const nx = ((e.clientX - cachedRect.left) / cachedRect.width) * 2 - 1;
      const ny = ((e.clientY - cachedRect.top) / cachedRect.height) * 2 - 1;
      targetX = Math.max(-1, Math.min(1, nx));
      targetY = Math.max(-1, Math.min(1, ny));
      schedule();
    };

    const onLeave = () => {
      cachedRect = null;
      targetX = 0;
      targetY = 0;
      schedule();
    };

    el.style.setProperty('--ptr-x', '0');
    el.style.setProperty('--ptr-y', '0');
    el.addEventListener('pointerenter', invalidateRect, { passive: true });
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    window.addEventListener('scroll', invalidateRect, { passive: true });
    window.addEventListener('resize', invalidateRect, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      el.removeEventListener('pointerenter', invalidateRect);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', invalidateRect);
      window.removeEventListener('resize', invalidateRect);
    };
  }, [ref, damping]);
}
