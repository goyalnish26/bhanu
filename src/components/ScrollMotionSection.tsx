import { useRef, type ReactNode, type RefObject } from 'react';
import {
  useElementScrollProgress,
  usePointerParallax,
} from '../hooks/useScrollProgress';

type MotionTag = 'div' | 'section' | 'article' | 'aside' | 'footer';

export interface ScrollMotionSectionProps {
  as?: MotionTag;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  /** Enable subtle pointer-driven 3D tilt parallax on hover. Defaults to true. */
  pointerParallax?: boolean;
}

/**
 * Reuses the site's native scroll-progress (`--scroll-p`, `--scroll-vp`) and
 * pointer-parallax (`--ptr-x`, `--ptr-y`) hooks so newly added photo spreads,
 * reels, and editorial interludes move identically to the original sections.
 */
export default function ScrollMotionSection({
  as = 'div',
  className = '',
  children,
  ariaLabel,
  ariaLabelledBy,
  pointerParallax = true,
}: ScrollMotionSectionProps) {
  const ref = useRef<HTMLElement | null>(null);

  useElementScrollProgress(ref, { start: 0.94, end: 0.2 });
  usePointerParallax(ref, pointerParallax ? 0.14 : 0);

  const combinedClass = ['motion-scroll-plate', className]
    .filter(Boolean)
    .join(' ');

  const commonProps = {
    className: combinedClass,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  };

  switch (as) {
    case 'section':
      return (
        <section ref={ref} {...commonProps}>
          {children}
        </section>
      );
    case 'article':
      return (
        <article ref={ref} {...commonProps}>
          {children}
        </article>
      );
    case 'aside':
      return (
        <aside ref={ref} {...commonProps}>
          {children}
        </aside>
      );
    case 'footer':
      return (
        <footer ref={ref} {...commonProps}>
          {children}
        </footer>
      );
    default:
      return (
        <div ref={ref as RefObject<HTMLDivElement>} {...commonProps}>
          {children}
        </div>
      );
  }
}
