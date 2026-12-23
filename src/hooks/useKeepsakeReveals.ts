import { useEffect } from 'react';

const INK_SELECTOR = [
  '.font-handwritten:not(.act0-marginalia)',
  '.ed-interlude__note',
  '.commentary-reality-note',
  '.pushkar-scribble',
  '.montage-note-hand',
  '.ticket-margin-note',
  '.earphones-handnote',
  '.jalmahal-margin-line',
  '.correspondence-signoff',
].join(',');
const PHOTO_SELECTOR = '.placeholder-slot--image img.placeholder-slot__media, .film-reel__video';

/**
 * Writes handwritten notes and develops photos the first time each one scrolls into view.
 * Progress lives in data attributes, which React leaves alone; without this hook
 * everything is simply visible.
 */
export function useKeepsakeReveals() {
  useEffect(() => {
    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const seen = new WeakSet<Element>();
    const pending = new Set<HTMLElement>();

    const start = (el: HTMLElement) => {
      pending.delete(el);
      el.dataset.reveal = el.dataset.reveal === 'ink-wait' ? 'ink-write' : 'photo-develop';
      el.addEventListener('animationend', (e) => {
        if (e.target === el) el.dataset.reveal = 'done';
      });
    };

    const viewport = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          viewport.unobserve(target);
          const el = target as HTMLElement;
          if (el instanceof HTMLImageElement && !el.complete) {
            el.addEventListener('load', () => start(el), { once: true });
          } else {
            start(el);
          }
        }
      },
      { threshold: 0.2, rootMargin: '0px 0px -6% 0px' },
    );

    const watch = (el: HTMLElement, state: string) => {
      if (seen.has(el)) return;
      seen.add(el);
      pending.add(el);
      el.dataset.reveal = state;
      if (state === 'ink-wait') {
        const ms = Math.max(800, Math.min(2600, (el.textContent?.length ?? 0) * 42));
        el.style.setProperty('--ink-ms', `${ms}ms`);
      }
      viewport.observe(el);
    };

    const scan = (root: ParentNode) => {
      root.querySelectorAll<HTMLElement>(INK_SELECTOR).forEach((el) => watch(el, 'ink-wait'));
      root.querySelectorAll<HTMLElement>(PHOTO_SELECTOR).forEach((el) => watch(el, 'photo-wait'));
    };

    // Chapters, letters and dialogs mount later, so follow what React adds
    const additions = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element && node.parentNode) scan(node.parentNode);
        }
      }
    });
    scan(document);
    additions.observe(document.body, { childList: true, subtree: true });

    return () => {
      additions.disconnect();
      viewport.disconnect();
      pending.forEach((el) => delete el.dataset.reveal);
    };
  }, []);
}
