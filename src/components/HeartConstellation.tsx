import type { CSSProperties } from 'react';

const STAR_COUNT = 22;

/** Stars along a heart curve, nudged off the line so it reads as a night sky. */
const STARS = Array.from({ length: STAR_COUNT }, (_, i) => {
  const t = (i / STAR_COUNT) * Math.PI * 2;
  const nudge = Math.sin(i * 12.9898) * 1.1;
  return {
    x: 50 + (16 * Math.sin(t) ** 3 + nudge * 0.6) * 2.8,
    y:
      43 -
      (13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t) +
        nudge * 0.5) *
        2.6,
    r: i % 4 === 0 ? 0.62 : 0.36,
  };
});

const OUTLINE = `${STARS.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('')}Z`;

export default function HeartConstellation() {
  return (
    <svg className="heart-constellation" viewBox="0 0 100 92" aria-hidden="true">
      <path className="heart-constellation__line" d={OUTLINE} pathLength={1} />
      {STARS.map((star, i) => (
        <circle
          key={i}
          className="heart-constellation__star"
          cx={star.x}
          cy={star.y}
          r={star.r}
          style={{ '--star-i': i } as CSSProperties}
        />
      ))}
    </svg>
  );
}
