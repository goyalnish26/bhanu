import { useEffect, useRef } from 'react';
import { Pause, Play } from 'lucide-react';

interface HairlineEarphonesProps {
  isPlaying: boolean;
  memoryOpen: boolean;
  onCue: () => void;
}

type Vec3 = [number, number, number];
type Vec2 = [number, number];

const VIEW_W = 400;
const VIEW_H = 320;
const CX = 200;
const CY = 152;
const SCALE = 1.62;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function projectIso(
  x: number,
  y: number,
  z: number,
  azDeg: number,
  tiltK: number,
): Vec2 {
  const az = (azDeg * Math.PI) / 180;
  const c = Math.cos(az);
  const s = Math.sin(az);
  const zf = Math.sqrt(Math.max(0.05, 1 - tiltK * tiltK));
  const rx = x * c - y * s;
  const ry = x * s + y * c;
  return [CX + SCALE * rx, CY + SCALE * (ry * tiltK - z * zf)];
}

function toPoly(pts: Vec2[]): string {
  return `M${pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}Z`;
}

function toOpen(pts: Vec2[]): string {
  if (pts.length < 2) return '';
  return `M${pts.map(([x, y]) => `${r2(x)} ${r2(y)}`).join('L')}`;
}

function toSeg(a: Vec2, b: Vec2): string {
  return `M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`;
}

/**
 * Generates points along an ellipse in local space and transforms each point.
 */
function sampleRing(
  rx: number,
  ry: number,
  steps: number,
  mapPoint: (u: number, v: number) => Vec3,
  azDeg: number,
  tiltK: number,
): Vec2[] {
  const pts: Vec2[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const p3 = mapPoint(rx * Math.cos(a), ry * Math.sin(a));
    pts.push(projectIso(p3[0], p3[1], p3[2], azDeg, tiltK));
  }
  return pts;
}

/**
 * Transforms a local earbud coordinate (side = -1 for left, +1 for right) into world 3D space.
 */
function budToWorld(
  lx: number,
  ly: number,
  lz: number,
  side: -1 | 1,
  sep: number,
  lift: number,
  leanRad: number,
): Vec3 {
  // Mirror across X for right earbud so both face outward cleanly while angled slightly forward
  const sx = lx * side;
  const yaw = side * (0.34 + leanRad);
  const pitch = 0.14;

  // Pitch around X
  const py = ly * Math.cos(pitch) - lz * Math.sin(pitch);
  const pz = ly * Math.sin(pitch) + lz * Math.cos(pitch);

  // Yaw around Z
  const wx = sx * Math.cos(yaw) - py * Math.sin(yaw);
  const wy = sx * Math.sin(yaw) + py * Math.cos(yaw);

  return [wx + side * (44 + sep), wy - 14, pz + 24 + lift];
}

export default function HairlineEarphones({
  isPlaying,
  memoryOpen,
  onCue,
}: HairlineEarphonesProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Imperative SVG node refs for zero-re-render 60fps spring updates
  const datumRef = useRef<SVGPathElement | null>(null);
  const wireLRef = useRef<SVGPathElement | null>(null);
  const wireRRef = useRef<SVGPathElement | null>(null);
  const wireStemRef = useRef<SVGPathElement | null>(null);

  const splitterSideRef = useRef<SVGPathElement | null>(null);
  const splitterTopRef = useRef<SVGPathElement | null>(null);
  const splitterDotRef = useRef<SVGCircleElement | null>(null);

  const jackBodyRef = useRef<SVGPathElement | null>(null);
  const jackSleeveRef = useRef<SVGPathElement | null>(null);
  const jackPinRef = useRef<SVGPathElement | null>(null);
  const jackBandsRef = useRef<SVGPathElement | null>(null);

  const lStemRef = useRef<SVGPathElement | null>(null);
  const lShellBackRef = useRef<SVGPathElement | null>(null);
  const lShellFrontRef = useRef<SVGPathElement | null>(null);
  const lTipRef = useRef<SVGPathElement | null>(null);
  const lTipRimRef = useRef<SVGPathElement | null>(null);
  const lGrilleRef = useRef<SVGCircleElement[]>([]);
  const lWavesRef = useRef<SVGPathElement[]>([]);

  const rStemRef = useRef<SVGPathElement | null>(null);
  const rShellBackRef = useRef<SVGPathElement | null>(null);
  const rShellFrontRef = useRef<SVGPathElement | null>(null);
  const rTipRef = useRef<SVGPathElement | null>(null);
  const rTipRimRef = useRef<SVGPathElement | null>(null);
  const rGrilleRef = useRef<SVGCircleElement[]>([]);
  const rWavesRef = useRef<SVGPathElement[]>([]);

  // Spring physics state
  const stateRef = useRef({
    targetX: 0,
    targetY: 0,
    x: 0,
    vx: 0,
    y: 0,
    vy: 0,
    pluck: 0,
    vPluck: 0,
    hover: false,
    playing: isPlaying,
    memoryOpen,
    waveTime: 0,
  });

  useEffect(() => {
    stateRef.current.playing = isPlaying;
    stateRef.current.memoryOpen = memoryOpen;
    if (isPlaying) {
      stateRef.current.vPluck += 22;
    }
  }, [isPlaying, memoryOpen]);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastTs = performance.now();

    const drawScene = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const s = stateRef.current;

      // Critically damped spring tracking for pointer X/Y and pluck impulse
      const kPos = 110;
      const dPos = 17;
      s.vx += (kPos * (s.targetX - s.x) - dPos * s.vx) * dt;
      s.x += s.vx * dt;
      s.vy += (kPos * (s.targetY - s.y) - dPos * s.vy) * dt;
      s.y += s.vy * dt;

      // Underdamped pluck oscillation for the shared wire
      s.vPluck += (-240 * s.pluck - 8.5 * s.vPluck) * dt;
      s.pluck += s.vPluck * dt;

      if (s.playing && !reducedMotion) {
        s.waveTime += dt * 3.1;
      } else if (s.hover && !reducedMotion) {
        s.waveTime += dt * 1.4;
      }

      const azDeg = 20 + s.x * 9;
      const tiltK = clamp(0.54 - s.y * 0.08, 0.42, 0.66);
      const sep = s.x * 8 + (s.playing ? 2.5 : 0);
      const lLift = clamp(-s.x * 5 + (1 - s.y) * 3, -6, 10);
      const rLift = clamp(s.x * 5 + (1 - s.y) * 3, -6, 10);
      const lean = s.x * 0.1;

      const P = (pt: Vec3) => projectIso(pt[0], pt[1], pt[2], azDeg, tiltK);

      // 1. Technical datum plane lines (--hl-lo dashed)
      if (datumRef.current) {
        const d1 = toSeg(P([-82, -14, -28]), P([82, -14, -28]));
        const d2 = toSeg(P([0, -48, -28]), P([0, 74, -28]));
        const d3 = toSeg(P([-44 - sep, -24, -28]), P([-44 - sep, -4, -28]));
        const d4 = toSeg(P([44 + sep, -24, -28]), P([44 + sep, -4, -28]));
        datumRef.current.setAttribute('d', `${d1}${d2}${d3}${d4}`);
      }

      // Compute Left & Right stem tip world anchor points
      const lStemBase = budToWorld(-3, 2, -23, -1, sep, lLift, lean);
      const rStemBase = budToWorld(-3, 2, -23, 1, sep, rLift, lean);
      const splitterTopPt: Vec3 = [s.x * 3, 20, -14];
      const splitterBottomPt: Vec3 = [s.x * 3, 29, -18];
      const jackAnchorPt: Vec3 = [22, 54, -25];

      // 2. Shared Y-wires with elastic pluck curvature
      if (wireLRef.current) {
        const a = P(lStemBase);
        const b = P([splitterTopPt[0] - 3, splitterTopPt[1] - 4, splitterTopPt[2]]);
        const c1 = P([
          lStemBase[0] * 0.85,
          lStemBase[1] + 18,
          lStemBase[2] - 18 + s.pluck * 0.45,
        ]);
        const c2 = P([
          splitterTopPt[0] - 14 + s.pluck * 0.35,
          splitterTopPt[1] - 12,
          splitterTopPt[2] + 4,
        ]);
        wireLRef.current.setAttribute(
          'd',
          `M${r2(a[0])} ${r2(a[1])}C${r2(c1[0])} ${r2(c1[1])},${r2(c2[0])} ${r2(c2[1])},${r2(b[0])} ${r2(b[1])}`,
        );
      }

      if (wireRRef.current) {
        const a = P(rStemBase);
        const b = P([splitterTopPt[0] + 3, splitterTopPt[1] - 4, splitterTopPt[2]]);
        const c1 = P([
          rStemBase[0] * 0.85,
          rStemBase[1] + 18,
          rStemBase[2] - 18 - s.pluck * 0.45,
        ]);
        const c2 = P([
          splitterTopPt[0] + 14 - s.pluck * 0.35,
          splitterTopPt[1] - 12,
          splitterTopPt[2] + 4,
        ]);
        wireRRef.current.setAttribute(
          'd',
          `M${r2(a[0])} ${r2(a[1])}C${r2(c1[0])} ${r2(c1[1])},${r2(c2[0])} ${r2(c2[1])},${r2(b[0])} ${r2(b[1])}`,
        );
      }

      if (wireStemRef.current) {
        const a = P(splitterBottomPt);
        const b = P(jackAnchorPt);
        const c1 = P([splitterBottomPt[0] - 8, 42, -23]);
        const c2 = P([6 + s.pluck * 0.4, 58, -26]);
        wireStemRef.current.setAttribute(
          'd',
          `M${r2(a[0])} ${r2(a[1])}C${r2(c1[0])} ${r2(c1[1])},${r2(c2[0])} ${r2(c2[1])},${r2(b[0])} ${r2(b[1])}`,
        );
      }

      // 3. Y-Splitter Junction Prism
      const sx = splitterTopPt[0];
      const sy = 24;
      const sz = -17;
      const topCorners: Vec2[] = [
        P([sx - 6, sy - 6, sz + 3]),
        P([sx + 6, sy - 6, sz + 3]),
        P([sx + 5, sy + 7, sz + 3]),
        P([sx - 5, sy + 7, sz + 3]),
      ];
      const botCorners: Vec2[] = [
        P([sx - 6, sy - 6, sz - 3]),
        P([sx + 6, sy - 6, sz - 3]),
        P([sx + 5, sy + 7, sz - 3]),
        P([sx - 5, sy + 7, sz - 3]),
      ];
      if (splitterSideRef.current) {
        splitterSideRef.current.setAttribute(
          'd',
          toPoly([
            topCorners[0],
            topCorners[3],
            topCorners[2],
            topCorners[1],
            botCorners[1],
            botCorners[2],
            botCorners[3],
            botCorners[0],
          ]),
        );
      }
      if (splitterTopRef.current) {
        splitterTopRef.current.setAttribute('d', toPoly(topCorners));
      }
      if (splitterDotRef.current) {
        const dc = P([sx, sy, sz + 3]);
        splitterDotRef.current.setAttribute('cx', String(r2(dc[0])));
        splitterDotRef.current.setAttribute('cy', String(r2(dc[1])));
      }

      // 4. Isometric 3.5mm TRS Jack Plug resting on floor plane
      const jx = jackAnchorPt[0];
      const jy = jackAnchorPt[1];
      const jz = jackAnchorPt[2];
      if (jackSleeveRef.current) {
        jackSleeveRef.current.setAttribute(
          'd',
          toPoly([
            P([jx - 2.5, jy - 2, jz + 2]),
            P([jx + 11, jy + 1, jz + 2.5]),
            P([jx + 11, jy + 4, jz - 2]),
            P([jx - 2.5, jy + 1, jz - 2]),
          ]),
        );
      }
      if (jackBodyRef.current) {
        jackBodyRef.current.setAttribute(
          'd',
          toPoly([
            P([jx + 10, jy, jz + 3.2]),
            P([jx + 23, jy + 2.8, jz + 3.2]),
            P([jx + 23, jy + 6.4, jz - 2.8]),
            P([jx + 10, jy + 3.6, jz - 2.8]),
          ]),
        );
      }
      if (jackPinRef.current) {
        jackPinRef.current.setAttribute(
          'd',
          toPoly([
            P([jx + 23, jy + 3.8, jz + 1.4]),
            P([jx + 37, jy + 6.9, jz + 1.1]),
            P([jx + 37, jy + 8.1, jz - 1.0]),
            P([jx + 23, jy + 5.2, jz - 1.3]),
          ]),
        );
      }
      if (jackBandsRef.current) {
        const b1 = toSeg(
          P([jx + 28, jy + 4.9, jz + 1.3]),
          P([jx + 28, jy + 6.1, jz - 1.2]),
        );
        const b2 = toSeg(
          P([jx + 32.5, jy + 5.9, jz + 1.2]),
          P([jx + 32.5, jy + 7.1, jz - 1.1]),
        );
        jackBandsRef.current.setAttribute('d', `${b1}${b2}`);
      }

      // 5. Render Left (-1) and Right (+1) 3D Isometric Earbud Assemblies
      const renderBud = (
        side: -1 | 1,
        lift: number,
        stemEl: SVGPathElement | null,
        shellBackEl: SVGPathElement | null,
        shellFrontEl: SVGPathElement | null,
        tipEl: SVGPathElement | null,
        tipRimEl: SVGPathElement | null,
        grilleEls: SVGCircleElement[],
        waveEls: SVGPathElement[],
      ) => {
        const W = (lx: number, ly: number, lz: number) =>
          budToWorld(lx, ly, lz, side, sep, lift, lean);

        // Stem cylinder (vertical tapered extrusion below acoustic chamber)
        if (stemEl) {
          const stemPts: Vec2[] = [
            P(W(-6.5, -2, -3)),
            P(W(-6.5, 2, -23)),
            P(W(-4.5, 3.8, -24.5)),
            P(W(-0.5, 2.5, -24.5)),
            P(W(1.5, 0.5, -23)),
            P(W(1.5, -2, -3)),
          ];
          stemEl.setAttribute('d', toPoly(stemPts));
        }

        // Acoustic chamber back shell (extruded ellipse behind faceplate)
        if (shellBackEl) {
          const backRing = sampleRing(
            13,
            13,
            24,
            (u, v) => W(u - 3, v * 0.45 - 6, v * 0.88 + 4),
            azDeg,
            tiltK,
          );
          shellBackEl.setAttribute('d', toPoly(backRing));
        }

        // Acoustic chamber front rim / faceplate
        if (shellFrontEl) {
          const frontRing = sampleRing(
            12,
            12,
            24,
            (u, v) => W(u + 1.5, v * 0.45 + 0.5, v * 0.88 + 4),
            azDeg,
            tiltK,
          );
          shellFrontEl.setAttribute('d', toPoly(frontRing));
        }

        // Silicone eartip nozzle extending outward (positive local X -> outward after side flip)
        if (tipEl) {
          const tipOuter = sampleRing(
            8.2,
            9.2,
            20,
            (u, v) => W(16 + u * 0.35, u * 0.8 + 2, v + 4.5),
            azDeg,
            tiltK,
          );
          tipEl.setAttribute('d', toPoly(tipOuter));
        }

        if (tipRimEl) {
          const tipInner = sampleRing(
            4.2,
            4.8,
            16,
            (u, v) => W(18.5 + u * 0.25, u * 0.65 + 2.4, v + 4.5),
            azDeg,
            tiltK,
          );
          tipRimEl.setAttribute('d', toPoly(tipInner));
        }

        // 5-dot acoustic micro-grille on earbud faceplate
        const grilleCoords: Array<[number, number]> = [
          [-2, 0],
          [2.5, 0],
          [0.2, 4.5],
          [0.2, -4.5],
          [-4.2, 4.2],
        ];
        grilleCoords.forEach(([gu, gv], idx) => {
          const dot = grilleEls[idx];
          if (!dot) return;
          const dp = P(W(gu + 1, gv * 0.45 + 0.6, gv * 0.88 + 4));
          dot.setAttribute('cx', String(r2(dp[0])));
          dot.setAttribute('cy', String(r2(dp[1])));
        });

        // 3 stereo sound wave arcs radiating outward from the nozzle
        waveEls.forEach((waveEl, idx) => {
          if (!waveEl) return;
          const phase = (s.waveTime + idx * 0.33 + (side > 0 ? 0.14 : 0)) % 1;
          const dist = 24 + idx * 8.5 + (s.playing ? phase * 5 : 0);
          const arcPts: Vec2[] = [];
          const span = 0.62 + idx * 0.08;
          for (let step = 0; step <= 8; step++) {
            const ang = -span + (2 * span * step) / 8;
            const localX = dist + Math.cos(ang) * 4;
            const localZ = 4.5 + Math.sin(ang) * (10 + idx * 4.5);
            arcPts.push(P(W(localX, 2, localZ)));
          }
          waveEl.setAttribute('d', toOpen(arcPts));
          const activeOpacity = s.playing
            ? 0.25 + 0.72 * Math.sin(phase * Math.PI)
            : s.hover
              ? 0.55 - idx * 0.12
              : 0.22 - idx * 0.05;
          waveEl.style.opacity = String(r2(Math.max(0.08, activeOpacity)));
        });
      };

      renderBud(
        -1,
        lLift,
        lStemRef.current,
        lShellBackRef.current,
        lShellFrontRef.current,
        lTipRef.current,
        lTipRimRef.current,
        lGrilleRef.current,
        lWavesRef.current,
      );

      renderBud(
        1,
        rLift,
        rStemRef.current,
        rShellBackRef.current,
        rShellFrontRef.current,
        rTipRef.current,
        rTipRimRef.current,
        rGrilleRef.current,
        rWavesRef.current,
      );

      const settled =
        !s.playing &&
        !s.hover &&
        Math.abs(s.targetX - s.x) < 0.002 &&
        Math.abs(s.targetY - s.y) < 0.002 &&
        Math.abs(s.vx) < 0.002 &&
        Math.abs(s.vy) < 0.002 &&
        Math.abs(s.pluck) < 0.02 &&
        Math.abs(s.vPluck) < 0.02;

      if (!settled && !reducedMotion) {
        rafId = window.requestAnimationFrame(drawScene);
      } else {
        rafId = 0;
      }
    };

    const ensureLoop = () => {
      if (!rafId && !reducedMotion) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(drawScene);
      }
    };

    // Draw initial frame synchronously
    drawScene(performance.now());

    // Keep animating if playing
    if (isPlaying && !reducedMotion) {
      ensureLoop();
    }

    const root = rootRef.current;
    if (!root) return () => window.cancelAnimationFrame(rafId);

    const onPointerMove = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      stateRef.current.targetX = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      stateRef.current.targetY = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      stateRef.current.hover = true;
      ensureLoop();
    };

    const onPointerLeave = () => {
      stateRef.current.targetX = 0;
      stateRef.current.targetY = 0;
      stateRef.current.hover = false;
      ensureLoop();
    };

    const onPointerDown = () => {
      stateRef.current.vPluck += 34;
      ensureLoop();
    };

    root.addEventListener('pointermove', onPointerMove);
    root.addEventListener('pointerleave', onPointerLeave);
    root.addEventListener('pointerdown', onPointerDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      root.removeEventListener('pointermove', onPointerMove);
      root.removeEventListener('pointerleave', onPointerLeave);
      root.removeEventListener('pointerdown', onPointerDown);
    };
  }, [isPlaying]);

  return (
    <button
      type="button"
      className="earphones-trigger-btn"
      onClick={() => {
        stateRef.current.vPluck += 38;
        onCue();
      }}
      aria-expanded={memoryOpen}
      aria-label="Play OK Jaanu cue and reveal Shared Earphones memory"
    >
      <div
        ref={rootRef}
        data-hairline=""
        data-hairline-theme="dark"
        className={`hairline-earphones ${isPlaying ? 'is-playing' : ''}`}
      >
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-label="Interactive isometric wired earphones sharing one cable"
        >
          {/* Architectural datum lines */}
          <path ref={datumRef} className="nf lo dash" />

          {/* Shared Y-cable & main stem */}
          <path
            ref={wireStemRef}
            className={`nf ${isPlaying ? 'hi' : 'sil'}`}
          />
          <path
            ref={wireLRef}
            className={`nf ${isPlaying ? 'hi' : 'sil'}`}
          />
          <path
            ref={wireRRef}
            className={`nf ${isPlaying ? 'hi' : 'sil'}`}
          />

          {/* 3.5mm TRS Jack Plug */}
          <g>
            <path ref={jackPinRef} className="sil" />
            <path ref={jackBandsRef} className="nf hi" />
            <path ref={jackBodyRef} className="sil" />
            <path ref={jackSleeveRef} className="mid" />
          </g>

          {/* Y-Splitter Prism */}
          <g>
            <path ref={splitterSideRef} className="sil" />
            <path ref={splitterTopRef} className={isPlaying ? 'hi' : 'sil'} />
            <circle
              ref={splitterDotRef}
              r="2.1"
              className={isPlaying ? 'dot' : 'dot m'}
            />
          </g>

          {/* Left Earbud Assembly */}
          <g>
            <path ref={lStemRef} className="sil" />
            <path ref={lShellBackRef} className="sil" />
            <path
              ref={lShellFrontRef}
              className={isPlaying ? 'hi' : 'sil'}
            />
            <path ref={lTipRef} className={isPlaying ? 'hi' : 'sil'} />
            <path ref={lTipRimRef} className="nf mid" />
            {[0, 1, 2, 3, 4].map((idx) => (
              <circle
                key={`lg-${idx}`}
                ref={(el) => {
                  if (el) lGrilleRef.current[idx] = el;
                }}
                r="1.35"
                className={isPlaying && idx < 2 ? 'dot' : 'dot m'}
              />
            ))}
            {[0, 1, 2].map((idx) => (
              <path
                key={`lw-${idx}`}
                ref={(el) => {
                  if (el) lWavesRef.current[idx] = el;
                }}
                className={`nf ${idx === 0 && isPlaying ? 'hi' : idx === 2 ? 'lo dash' : ''}`}
              />
            ))}
          </g>

          {/* Right Earbud Assembly */}
          <g>
            <path ref={rStemRef} className="sil" />
            <path ref={rShellBackRef} className="sil" />
            <path
              ref={rShellFrontRef}
              className={isPlaying ? 'hi' : 'sil'}
            />
            <path ref={rTipRef} className={isPlaying ? 'hi' : 'sil'} />
            <path ref={rTipRimRef} className="nf mid" />
            {[0, 1, 2, 3, 4].map((idx) => (
              <circle
                key={`rg-${idx}`}
                ref={(el) => {
                  if (el) rGrilleRef.current[idx] = el;
                }}
                r="1.35"
                className={isPlaying && idx < 2 ? 'dot' : 'dot m'}
              />
            ))}
            {[0, 1, 2].map((idx) => (
              <path
                key={`rw-${idx}`}
                ref={(el) => {
                  if (el) rWavesRef.current[idx] = el;
                }}
                className={`nf ${idx === 0 && isPlaying ? 'hi' : idx === 2 ? 'lo dash' : ''}`}
              />
            ))}
          </g>
        </svg>
      </div>

      <span className="earphones-cue-btn">
        {isPlaying ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
        {isPlaying ? 'Playing Cue: "OK Jaanu"' : 'Tap Earphones — Cue "OK Jaanu"'}
      </span>
    </button>
  );
}
