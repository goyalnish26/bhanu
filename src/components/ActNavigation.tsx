import { useLayoutEffect, useRef } from 'react';
import { useEditorial } from '../context/EditorialContext';
import type { ActId } from '../types/editorial';
import { attachLiquidGlass } from '../utils/liquidGlass';

interface ChapterItem {
  id: ActId;
  label: string;
}

const CHAPTERS: ChapterItem[] = [
  { id: 0, label: 'Clearance' },
  { id: 1, label: 'Cover' },
  { id: 2, label: 'Spreads' },
  { id: 3, label: 'Twilight' },
  { id: 4, label: 'Birthday' },
  { id: 5, label: 'Finale' },
];

const ACT_FOLIO_LABEL: Record<ActId, string> = {
  0: 'DOSSIER',
  1: 'ACT I / VI',
  2: 'ACT II / VI',
  3: 'ACT III / VI',
  4: 'ACT IV / VI',
  5: 'ACT V / VI',
};

export default function ActNavigation() {
  const { currentAct, setCurrentAct, isUnsealed, isTwilight } = useEditorial();
  const linksRef = useRef<HTMLElement | null>(null);
  const dropRef = useRef<HTMLSpanElement | null>(null);

  // Keep the droplet under the active chapter, including after fonts load or the bar resizes
  useLayoutEffect(() => {
    const links = linksRef.current;
    const drop = dropRef.current;
    const active = links?.querySelector<HTMLElement>('[aria-current]');
    if (!links || !drop || !active) return;

    const place = () => {
      drop.style.width = `${active.offsetWidth}px`;
      drop.style.transform = `translateX(${active.offsetLeft}px)`;
    };
    place();
    links.scrollTo({
      left: active.offsetLeft - (links.clientWidth - active.offsetWidth) / 2,
      behavior: drop.classList.contains('is-ready') ? 'smooth' : 'instant',
    });
    const ready = requestAnimationFrame(() => drop.classList.add('is-ready'));
    const resize = new ResizeObserver(place);
    resize.observe(links);
    resize.observe(active);
    return () => {
      cancelAnimationFrame(ready);
      resize.disconnect();
    };
  }, [currentAct, isUnsealed]);

  if (!isUnsealed) {
    return null;
  }

  return (
    <header
      ref={attachLiquidGlass}
      className="editorial-nav liquid-glass"
      data-theme-mode={isTwilight ? 'twilight' : 'editorial'}
    >
      <div className="editorial-nav__inner">
        <div className="editorial-nav__brand">
          <span className="editorial-nav__title">THE BHONDU EDIT</span>
          <span className="editorial-nav__folio">
            VOL. 25.12 &bull; DEC 25, 2026
          </span>
        </div>

        <nav ref={linksRef} className="editorial-nav__links" aria-label="Editorial chapters">
          <span ref={dropRef} className="editorial-nav__drop" aria-hidden="true" />
          {CHAPTERS.map((chapter) => {
            const isActive = currentAct === chapter.id;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => setCurrentAct(chapter.id)}
                className={`editorial-nav__link ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                {chapter.label}
              </button>
            );
          })}
        </nav>

        <span className="editorial-nav__page font-meta" aria-hidden="true">
          {ACT_FOLIO_LABEL[currentAct]}
        </span>
      </div>

      <div className="editorial-nav__ribbon" aria-hidden="true" />
    </header>
  );
}

export function EditorialFooter() {
  const { isUnsealed, momoTapCount, incrementMomoTap } = useEditorial();

  if (!isUnsealed) {
    return null;
  }

  return (
    <footer className="ed-footer">
      <div className="ed-footer__inner">
        <button
          type="button"
          onClick={incrementMomoTap}
          className={`momo-trigger ${momoTapCount > 0 ? 'is-warm' : ''}`}
          title="Chhota Momo"
          aria-label="Chhota Momo secret emblem"
          data-testid="momo-easter-egg"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M14 5.5C9.2 5.5 5.2 10.6 4.5 15.8C4.1 18.8 6.4 21.5 14 21.5C21.6 21.5 23.9 18.8 23.5 15.8C22.8 10.6 18.8 5.5 14 5.5Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M14 5.5C12.9 7.8 12.6 9.8 12.8 11.4M14 5.5C15.1 7.8 15.4 9.8 15.2 11.4M10.4 7.1C9.9 8.8 9.8 10.2 10.1 11.5M17.6 7.1C18.1 8.8 18.2 10.2 17.9 11.5"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            <circle cx="11.2" cy="15.4" r="0.85" fill="currentColor" />
            <circle cx="16.8" cy="15.4" r="0.85" fill="currentColor" />
            <path
              d="M12.3 17.5C13.1 18.3 14.9 18.3 15.7 17.5"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          </svg>
          {momoTapCount > 0 && momoTapCount < 4 ? (
            <span className="momo-trigger__dots" aria-hidden="true">
              {Array.from({ length: momoTapCount }).map((_, idx) => (
                <span key={idx} className="momo-trigger__dot" />
              ))}
            </span>
          ) : null}
        </button>

        <div className="ed-footer__colophon">
          <span>THE BHONDU EDIT</span>
          <span className="ed-footer__sep" aria-hidden="true">
            /
          </span>
          <span>VOL. 25.12 &bull; DEC 25, 2026</span>
          <span className="ed-footer__sep" aria-hidden="true">
            /
          </span>
          <span>PRINTED FOR BHONDU</span>
        </div>
      </div>
    </footer>
  );
}
