import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Disc3, Download, Film, Headphones, Heart, Pause, Play, Receipt } from 'lucide-react';
import { Phosphor } from '@lucasmarkes/hairline/react';
import { MEDIA_SLOTS } from '../../config/mediaManifest';
import { formatAudioTime } from '../../utils/formatTime';
import { releasePetals } from '../../utils/petals';
import { useEditorial } from '../../context/EditorialContext';
import {
  useElementScrollProgress,
  usePointerParallax,
} from '../../hooks/useScrollProgress';
import HairlineEarphones from '../HairlineEarphones';
import PlaceholderSlot from '../PlaceholderSlot';
import '../../styles/acts23.css';
import '../../styles/acts45.css';

interface ReceiptLine {
  label: string;
  value: string;
}

const BARCODE_WEIGHTS = [
  2, 1, 3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 1, 3, 2, 4, 1, 2, 1, 2, 3, 1, 2, 1, 3, 2,
  1, 4, 1, 2, 1, 2, 3, 1, 2,
];

export default function Act5CinemaFinale() {
  const {
    stats,
    activeTrackId,
    isPlaying,
    audioCurrentTime,
    audioDuration,
    setActiveTrack,
    togglePlay,
    seekTo,
    showToast,
  } = useEditorial();
  const [isDownloading, setIsDownloading] = useState(false);
  const [earphoneMemoryOpen, setEarphoneMemoryOpen] = useState(false);
  const [okJaanuMetaDuration, setOkJaanuMetaDuration] = useState<number>(0);
  const [isSeekingDeck, setIsSeekingDeck] = useState<boolean>(false);
  const [deckSeekValue, setDeckSeekValue] = useState<number>(0);

  const cinemaRef = useRef<HTMLElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const earphonesSectionRef = useRef<HTMLElement | null>(null);
  const earphonesRef = useRef<HTMLDivElement | null>(null);
  const letterRef = useRef<HTMLElement | null>(null);
  const receiptColRef = useRef<HTMLElement | null>(null);

  useElementScrollProgress(headerRef, { start: 0.96, end: 0.25 });
  useElementScrollProgress(cinemaRef, { start: 0.96, end: 0.25 });
  usePointerParallax(cinemaRef);
  useElementScrollProgress(earphonesSectionRef, { start: 0.94, end: 0.22 });
  useElementScrollProgress(earphonesRef, { start: 0.94, end: 0.22 });
  usePointerParallax(earphonesRef);
  useElementScrollProgress(letterRef, { start: 0.95, end: 0.25 });
  useElementScrollProgress(receiptColRef, { start: 0.98, end: 0.68 });

  // Live continuous scroll-reactive choreography for the final birthday letter
  useEffect(() => {
    const letterEl = letterRef.current;
    if (!letterEl) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const paragraphs = Array.from(
      letterEl.querySelectorAll<HTMLElement>('.act5-letter__lead, .act5-letter__para'),
    );
    const dividers = Array.from(
      letterEl.querySelectorAll<HTMLElement>('.act5-letter__divider, .act5-letter__crest'),
    );
    const vineDraw = letterEl.querySelector<SVGPathElement>('.act5-letter__vine-draw');
    const vineLen = vineDraw ? vineDraw.getTotalLength() : 0;
    if (vineDraw && vineLen > 0) {
      vineDraw.style.strokeDasharray = `${vineLen}`;
      vineDraw.style.strokeDashoffset = prefersReduced ? '0' : `${vineLen}`;
    }

    if (prefersReduced) {
      letterEl.style.setProperty('--letter-p', '1');
      paragraphs.forEach((el) => {
        el.dataset.reading = 'past';
        el.classList.add('is-in');
      });
      dividers.forEach((el) => el.classList.add('is-in'));
      return;
    }

    let rafId: number | null = null;
    let finalePetalsFired = false;

    const updateLive = () => {
      rafId = null;
      const rect = letterEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      // Continuous 0..1 progress while reading from top of letter to signature
      const startLine = vh * 0.52;
      const total = Math.max(1, rect.height - vh * 0.42);
      const p = Math.max(0, Math.min(1, (startLine - rect.top) / total));
      letterEl.style.setProperty('--letter-p', p.toFixed(4));

      // Exact pixel stroke draw on left margin SVG vine (works in every browser)
      if (vineDraw && vineLen > 0) {
        vineDraw.style.strokeDashoffset = `${(vineLen * (1 - p)).toFixed(2)}`;
      }

      // Live reading spotlight on paragraphs (active / past / upcoming)
      const focusY = vh * 0.48;
      let activeEl: HTMLElement | null = null;
      let bestDist = Infinity;

      for (const el of paragraphs) {
        const er = el.getBoundingClientRect();
        const center = er.top + er.height * 0.4;
        const dist = Math.abs(center - focusY);
        if (er.top < vh * 0.9 && er.bottom > vh * 0.08 && dist < bestDist) {
          bestDist = dist;
          activeEl = el;
        }
      }

      for (const el of paragraphs) {
        const er = el.getBoundingClientRect();
        if (er.top < vh * 0.92) {
          el.classList.add('is-in');
        }
        if (el === activeEl) {
          el.dataset.reading = 'active';
        } else if (er.top < focusY) {
          el.dataset.reading = 'past';
        } else {
          el.dataset.reading = 'upcoming';
        }
      }

      // Animate dividers & finale wax crest live as they enter/leave view
      for (const el of dividers) {
        const er = el.getBoundingClientRect();
        if (er.top < vh * 0.86) {
          el.classList.add('is-in');
        } else if (er.top > vh * 1.05) {
          el.classList.remove('is-in');
        }
      }

      // Gentle rose petal shower when she reaches the Chunnuu signature
      if (p > 0.94 && !finalePetalsFired) {
        finalePetalsFired = true;
        releasePetals('fall');
      }
    };

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateLive);
      }
    };

    updateLive();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const src = MEDIA_SLOTS.okJaanuAudioCue.src.trim();
    if (!src) return;

    const probe = new Audio();
    probe.preload = 'metadata';
    const onMeta = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setOkJaanuMetaDuration(probe.duration);
      }
    };
    probe.addEventListener('loadedmetadata', onMeta);
    probe.src = src;

    return () => {
      probe.removeEventListener('loadedmetadata', onMeta);
      probe.removeAttribute('src');
      probe.load();
    };
  }, []);

  const isOkJaanuActive = activeTrackId === 'ok-jaanu';
  const isOkJaanuPlaying = isOkJaanuActive && isPlaying;
  const deckDuration =
    isOkJaanuActive && audioDuration > 0 ? audioDuration : okJaanuMetaDuration;
  const deckTime = isSeekingDeck
    ? deckSeekValue
    : isOkJaanuActive
      ? audioCurrentTime
      : 0;
  const deckProgressPct =
    deckDuration > 0
      ? Math.min(100, Math.max(0, (deckTime / deckDuration) * 100))
      : 0;

  const handleEarphoneCue = () => {
    setEarphoneMemoryOpen(true);
    if (isOkJaanuActive) {
      togglePlay();
    } else {
      setActiveTrack('ok-jaanu', true);
      showToast('"OK Jaanu" laga diya, neeche wala yaad padh.');
    }
  };

  const handleDeckPlayToggle = () => {
    if (isOkJaanuActive) {
      togglePlay();
    } else {
      setActiveTrack('ok-jaanu', true);
    }
  };

  const handleDeckSeekStart = () => {
    setIsSeekingDeck(true);
    setDeckSeekValue(deckTime);
  };

  const handleDeckSeekChange = (nextTime: number) => {
    setDeckSeekValue(nextTime);
    seekTo(nextTime, 'ok-jaanu');
  };

  const handleDeckSeekEnd = () => {
    setIsSeekingDeck(false);
  };

  const staticLines = useMemo<ReceiptLine[]>(
    () => [
      { label: 'ALIASES', value: 'Bhondu / Chhota Momo / Noel' },
      { label: 'BIKE SETUP', value: "Friend's bike required" },
      { label: 'ANTHEM', value: 'OK Jaanu' },
      { label: 'SANDWICH RATING', value: '5/5 Michelin Stars' },
      { label: 'ISSUE DATE', value: 'DEC 25, 2026' },
    ],
    [],
  );

  const sessionLines = useMemo<ReceiptLine[]>(
    () => [
      {
        label: 'DINNER ORDER',
        value: stats.chosenFood ?? 'Steamed Momos + Spicy Chutney',
      },
      {
        label: 'CANDLES WISHED',
        value: stats.candlesBlown ? 'Blown & Sealed' : 'Lit & Waiting',
      },
      {
        label: 'HAPPY DANCE',
        value: stats.happyDanceUnlocked ? 'Active' : 'Queued',
      },
      {
        label: 'QUIZ / ENVELOPES',
        value: `${stats.quizScore}/4 • ${stats.envelopesOpened.length}/3 opened`,
      },
    ],
    [stats],
  );

  const handleDownloadReceipt = useCallback(() => {
    setIsDownloading(true);
    try {
      const scale = 2;
      const width = 460;
      const height = 740;
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIsDownloading(false);
        showToast('Could not initialize keepsake canvas.');
        return;
      }

      ctx.scale(scale, scale);

      // Midnight-rose ground
      ctx.fillStyle = '#120910';
      ctx.fillRect(0, 0, width, height);

      // Hairline rose-champagne border
      ctx.strokeStyle = 'rgba(247, 200, 216, 0.38)';
      ctx.lineWidth = 1;
      ctx.strokeRect(14, 14, width - 28, height - 28);

      // Serrated thermal paper
      const paperX = 40;
      const paperY = 38;
      const paperW = width - 80;
      const paperH = height - 76;
      const toothW = 14;
      const toothH = 8;

      ctx.beginPath();
      ctx.moveTo(paperX, paperY + toothH);
      for (let x = paperX; x < paperX + paperW; x += toothW) {
        const nextX = Math.min(x + toothW, paperX + paperW);
        const midX = (x + nextX) / 2;
        ctx.lineTo(midX, paperY);
        ctx.lineTo(nextX, paperY + toothH);
      }
      ctx.lineTo(paperX + paperW, paperY + paperH - toothH);
      for (let x = paperX + paperW; x > paperX; x -= toothW) {
        const nextX = Math.max(x - toothW, paperX);
        const midX = (x + nextX) / 2;
        ctx.lineTo(midX, paperY + paperH);
        ctx.lineTo(nextX, paperY + paperH - toothH);
      }
      ctx.closePath();
      ctx.fillStyle = '#F7EDE2';
      ctx.fill();

      // Header text
      const centerX = width / 2;
      let y = paperY + 42;

      ctx.fillStyle = '#1A0E14';
      ctx.textAlign = 'center';
      ctx.font = 'bold 17px "Courier New", monospace';
      ctx.fillText('THE BHONDU EDIT', centerX, y);

      y += 20;
      ctx.fillStyle = '#5C444D';
      ctx.font = 'bold 10.5px "Courier New", monospace';
      ctx.fillText("OFFICIAL SUMMARY OF BHONDU'S YEAR", centerX, y);

      y += 16;
      ctx.font = '10px "Courier New", monospace';
      ctx.fillText("VOL. 25.12 • COLLECTOR'S RECEIPT", centerX, y);

      const drawDashedRule = (ruleY: number) => {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(28, 18, 22, 0.38)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(paperX + 22, ruleY);
        ctx.lineTo(paperX + paperW - 22, ruleY);
        ctx.stroke();
        ctx.restore();
      };

      const drawRows = (lines: ReceiptLine[], startY: number): number => {
        let cursorY = startY;
        const leftX = paperX + 24;
        const rightX = paperX + paperW - 24;
        const maxRowW = rightX - leftX;

        const wrapText = (text: string, maxW: number): string[] => {
          const words = text.split(' ');
          const wrapped: string[] = [];
          let current = '';
          for (const word of words) {
            const candidate = current ? `${current} ${word}` : word;
            if (current && ctx.measureText(candidate).width > maxW) {
              wrapped.push(current);
              current = word;
            } else {
              current = candidate;
            }
          }
          if (current) wrapped.push(current);
          return wrapped.length > 0 ? wrapped : [text];
        };

        for (const item of lines) {
          ctx.textAlign = 'left';
          ctx.fillStyle = '#5C444D';
          ctx.font = '11px "Courier New", monospace';
          const labelW = ctx.measureText(item.label).width;
          ctx.fillText(item.label, leftX, cursorY);

          ctx.textAlign = 'right';
          ctx.fillStyle = '#1C1216';
          ctx.font = 'bold 11.5px "Courier New", monospace';
          const valueW = ctx.measureText(item.value).width;

          if (labelW + 12 + valueW <= maxRowW) {
            ctx.fillText(item.value, rightX, cursorY);
            cursorY += 27;
          } else {
            const wrapped = wrapText(item.value, maxRowW);
            cursorY += 16;
            wrapped.forEach((line, idx) => {
              ctx.fillText(line, rightX, cursorY);
              cursorY += idx === wrapped.length - 1 ? 25 : 15;
            });
          }
        }
        return cursorY;
      };

      y += 22;
      drawDashedRule(y);
      y += 26;
      y = drawRows(staticLines, y);

      y += 2;
      drawDashedRule(y);
      y += 26;
      y = drawRows(sessionLines, y);

      y += 4;
      drawDashedRule(y);

      // Decorative barcode
      y += 22;
      const totalBarWidth = BARCODE_WEIGHTS.reduce(
        (acc, w) => acc + w * 2 + 2,
        0,
      );
      let barX = centerX - totalBarWidth / 2;
      ctx.fillStyle = '#1C1216';
      BARCODE_WEIGHTS.forEach((w, idx) => {
        const bw = w * 2;
        const bh = idx % 5 === 0 ? 44 : 36;
        ctx.fillRect(barX, y, bw, bh);
        barX += bw + 2;
      });

      y += 60;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5C444D';
      ctx.font = '10px "Courier New", monospace';
      ctx.fillText('2512 - 1102 - BHONDU - 2026', centerX, y);

      y += 24;
      ctx.fillStyle = '#9E2A4B';
      ctx.font = 'bold 11px "Courier New", monospace';
      ctx.fillText('NO RETURNS • ONLY KEEPSAKES', centerX, y);

      y += 18;
      ctx.fillStyle = '#5C444D';
      ctx.font = '10px "Courier New", monospace';
      ctx.fillText('HAPPY BIRTHDAY, CHHOTA MOMO', centerX, y);

      const triggerDownload = (href: string) => {
        const link = document.createElement('a');
        link.href = href;
        link.download = 'bhondu-edit-vol-25-12-receipt.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Saved bhondu-edit-vol-25-12-receipt.png');
      };

      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob((blob) => {
          try {
            if (blob) {
              const url = URL.createObjectURL(blob);
              triggerDownload(url);
              window.setTimeout(() => URL.revokeObjectURL(url), 2500);
            } else {
              triggerDownload(canvas.toDataURL('image/png'));
            }
          } finally {
            setIsDownloading(false);
          }
        }, 'image/png');
        return;
      }

      triggerDownload(canvas.toDataURL('image/png'));
      setIsDownloading(false);
    } catch (error) {
      setIsDownloading(false);
      throw error;
    }
  }, [sessionLines, showToast, staticLines]);

  return (
    <section className="ed-sheet" aria-labelledby="act5-heading">
      <div className="ed-folio-bar">
        <span>FEB 11 CINEMA &amp; KEEPSAKE FINALE</span>
        <span>VOL. 25.12 &bull; DECEMBER 25, 2026</span>
      </div>

      <header ref={headerRef} className="act45-header act45-header--split act45-header--scroll">
        <div className="act45-watermark font-editorial" aria-hidden="true">
          11.02
        </div>
        <div className="editorial-split-head">
          <div>
            <h1 id="act5-heading" className="act45-title font-editorial">
              February 11 &amp; Your Keepsake
            </h1>
            <p className="act45-subtitle font-literary">
              Dono &ldquo;OK Jaanu&rdquo; wale moments ek hi jagah rakhe h. Play ke baad bike pe
              shared earphones, aur Feb 11 ko gaadi rok k bouquet dena jab tu us saree mein thi.
              Saath mein last note aur save krne ke liye tera receipt.
            </p>
          </div>
          <Phosphor
            play
            intensity={0.7}
            theme="dark"
            label="Interactive phosphor dot matrix"
            className="hairline-figure"
          />
        </div>
      </header>

      <div className="act5-stack">
        {/* 1. Vertical Cinema Playbill (9:16 portrait video framed cleanly with zero crop) */}
        <article
          ref={cinemaRef}
          className="act5-cinema act5-cinema--scroll"
          aria-label="Feb 11 Propose Day Screening"
        >
          <div className="act5-cinema__marquee">
            <span className="act5-cinema__tag font-meta">
              <Film size={13} aria-hidden="true" />
              Feb 11 • Propose Day • Vertical Premiere
            </span>
            <button
              type="button"
              className="ed-btn ed-btn--ghost act5-cinema__cue-btn"
              onClick={() => {
                setActiveTrack('ok-jaanu', true);
                showToast('"OK Jaanu" chala diya turntable pe.');
              }}
            >
              <Disc3 size={14} aria-hidden="true" />
              Cue &ldquo;OK Jaanu&rdquo; on Turntable
            </button>
          </div>

          <div className="act5-cinema-playbill">
            <PlaceholderSlot
              slotKey="feb11ProposeVideo"
              kind="video"
              label={MEDIA_SLOTS.feb11ProposeVideo.label}
              src={MEDIA_SLOTS.feb11ProposeVideo.src}
              dark
              portraitReel
              posterAt={9}
              caption='Feb 11 — original vertical reel, framed whole without cropping.'
            />

            <div className="act5-cinema-playbill__notes">
              <span className="ed-meta-label" style={{ color: '#F3C6D3' }}>
                Feature Screening &bull; 9:16 Portrait Print
              </span>
              <h2 className="act5-cinema-playbill__title font-editorial">
                February 11 &bull; Propose Day
              </h2>
              <p className="act5-cinema-playbill__body font-literary">
                Video portrait mein tha isliye poora frame seedha rakha h, kuch kaata nhi.
                &ldquo;OK Jaanu&rdquo; chala k dekh lena jab bhi Feb 11 wapas jeena ho.
              </p>

              <div className="act5-cinema-playbill__meta font-meta">
                <div className="act5-cinema-playbill__item">
                  <span className="act5-cinema-playbill__key">Date</span>
                  <span className="act5-cinema-playbill__val">February 11 • Propose Day</span>
                </div>
                <div className="act5-cinema-playbill__item">
                  <span className="act5-cinema-playbill__key">Soundtrack</span>
                  <span className="act5-cinema-playbill__val">&ldquo;OK Jaanu&rdquo; on car speakers</span>
                </div>
                <div className="act5-cinema-playbill__item">
                  <span className="act5-cinema-playbill__key">Runtime</span>
                  <span className="act5-cinema-playbill__val">00:46 • Full vertical frame</span>
                </div>
                <div className="act5-cinema-playbill__item">
                  <span className="act5-cinema-playbill__key">Lead Role</span>
                  <span className="act5-cinema-playbill__val">Bhondu in that saree</span>
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* 1B. Shared Earphones & "OK Jaanu" — paired right beside Feb 11 */}
        <article
          ref={earphonesSectionRef}
          className="spread-section spread-scroll-earphones"
          aria-labelledby="spread-earphones-title"
          style={{ margin: 0, paddingTop: '1rem' }}
        >
          <div className="spread-watermark font-editorial" aria-hidden="true">
            OK
          </div>
          <div className="spread-section-header">
            <h2 id="spread-earphones-title" className="spread-section-title">
              Shared Earphones &amp; &ldquo;OK Jaanu&rdquo;
            </h2>
            <p className="spread-section-sub">
              Play ke baad wapas aate time wali ride. Earphones tap kr ya niche se gaana chala le.
            </p>
          </div>

          <div ref={earphonesRef} className="earphones-spread earphones-spread--scroll">
            <div className={`earphones-stage ${isOkJaanuPlaying ? 'is-playing' : ''}`}>
              <HairlineEarphones
                isPlaying={isOkJaanuPlaying}
                memoryOpen={earphoneMemoryOpen}
                onCue={handleEarphoneCue}
              />

              <div className="earphones-audio-slot">
                <div
                  className={`earphones-deck ${isOkJaanuPlaying ? 'is-playing' : ''}`}
                  data-testid="earphones-audio-deck"
                >
                  <div className="earphones-deck__head">
                    <button
                      type="button"
                      className="earphones-deck__play"
                      onClick={handleDeckPlayToggle}
                      aria-label={
                        isOkJaanuPlaying
                          ? 'Pause OK Jaanu Title Track'
                          : 'Play OK Jaanu Title Track'
                      }
                      data-testid="earphones-deck-play"
                    >
                      {isOkJaanuPlaying ? (
                        <Pause size={15} aria-hidden="true" />
                      ) : (
                        <Play size={15} aria-hidden="true" />
                      )}
                    </button>

                    <div className="earphones-deck__meta">
                      <span className="earphones-deck__eyebrow font-meta">
                        {isOkJaanuPlaying ? (
                          <span className="earphones-deck__eq" aria-hidden="true">
                            <span />
                            <span />
                            <span />
                          </span>
                        ) : (
                          <Headphones size={11} aria-hidden="true" />
                        )}
                        A.R. Rahman &bull; Shared Earphones
                      </span>
                      <span className="earphones-deck__title">
                        &ldquo;OK Jaanu&rdquo; Title Track
                      </span>
                    </div>

                    <span className="earphones-deck__badge font-meta">
                      {isOkJaanuPlaying
                        ? 'Playing'
                        : isOkJaanuActive
                          ? 'Paused'
                          : 'Synced'}
                    </span>
                  </div>

                  <div className="earphones-deck__scrub">
                    <span className="earphones-deck__time" data-testid="earphones-deck-current">
                      {formatAudioTime(deckTime)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={deckDuration > 0 ? deckDuration : 100}
                      step={0.1}
                      value={deckDuration > 0 ? Math.min(deckTime, deckDuration) : 0}
                      disabled={deckDuration <= 0}
                      onPointerDown={handleDeckSeekStart}
                      onChange={(e) => handleDeckSeekChange(Number(e.currentTarget.value))}
                      onPointerUp={handleDeckSeekEnd}
                      onPointerCancel={handleDeckSeekEnd}
                      onBlur={handleDeckSeekEnd}
                      onKeyUp={handleDeckSeekEnd}
                      aria-label="Seek position in OK Jaanu Title Track"
                      aria-valuetext={`${formatAudioTime(deckTime)} of ${deckDuration > 0 ? formatAudioTime(deckDuration) : 'unknown duration'}`}
                      className="earphones-deck__slider"
                      style={{ '--seek-pct': `${deckProgressPct}%` } as CSSProperties}
                      data-testid="earphones-deck-slider"
                    />
                    <span className="earphones-deck__time" data-testid="earphones-deck-duration">
                      {deckDuration > 0 ? formatAudioTime(deckDuration) : '--:--'}
                    </span>
                  </div>
                </div>

                <p className="earphones-deck__caption">
                  Shared earphones &mdash; synced live with the Turntable
                </p>
              </div>
            </div>

            <div className="earphones-memory-col">
              {!earphoneMemoryOpen ? (
                <div className="earphones-memory-sealed">
                  <Headphones size={24} style={{ color: 'var(--accent-rose)' }} />
                  <p>
                    &ldquo;Play ke baad bike pe wapas aate time, ek wire dono ne lagaya tha aur
                    &lsquo;OK Jaanu&rsquo; chal rha tha…&rdquo;
                  </p>
                  <button type="button" className="earphones-cue-btn" onClick={handleEarphoneCue}>
                    <Headphones size={14} />
                    Read This Memory
                  </button>
                </div>
              ) : (
                <div className="earphones-memory-open">
                  <blockquote className="earphones-quote">
                    &ldquo;Jab &lsquo;OK Jaanu&rsquo; chal rha tha aur humne ek dusre ko dekha,
                    bas wahi pe sab samajh aa gaya tha. Kuch bolne ki zaroorat hi nhi padi.&rdquo;
                  </blockquote>
                  <p className="earphones-prose editorial-dropcap">
                    Play ke baad bike pe wapas aa rahe the, ek earphone tere kaan mein ek mere
                    mein, aur thandi hawa lag rhi thi. Aas paas sab shaant sa ho gaya tha aur jab
                    humne ek dusre ko dekha, mujhe us din pakka lag gaya tha.
                  </p>
                  <p className="earphones-prose">
                    Aaj bhi &ldquo;OK Jaanu&rdquo; ki starting bajti h toh wahi ride yaad aa jaati h.
                  </p>
                  <p className="earphones-handnote">
                    — Abhi tak mera sabse favourite gaana h ye.
                  </p>
                </div>
              )}
            </div>
          </div>
        </article>

        {/* 2. Editor's Letter + 3. Keepsake Thermal Receipt */}
        <div className="act5-keepsake-grid">
          {/* Print Stationery Editor's Letter */}
          <article
            ref={letterRef}
            className="act5-letter act5-letter--scroll"
            aria-label="Editor's Birthday Letter"
          >
            {/* Sticky live reading progress ink ribbon with travelling heart */}
            <div className="act5-letter__progress" aria-hidden="true">
              <span className="act5-letter__progress-fill" />
              <span className="act5-letter__progress-heart">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 21s-7.5-4.7-9.6-9C.6 8.3 2.5 4.5 6.4 4.5c2.2 0 3.7 1.1 4.6 2.5.9-1.4 2.4-2.5 4.6-2.5 3.9 0 5.8 3.8 4 7.5-2.1 4.3-7.6 9-7.6 9z" />
                </svg>
              </span>
            </div>

            {/* Ambient floating hearts & sparkles (drift live with scroll parallax) */}
            <div className="act5-letter__ambient" aria-hidden="true">
              <svg className="act5-letter__spark act5-letter__spark--1" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L13.8 9.2L21 11L13.8 12.8L12 20L10.2 12.8L3 11L10.2 9.2L12 2Z" fill="currentColor" opacity="0.55" />
              </svg>
              <svg className="act5-letter__spark act5-letter__spark--2" viewBox="0 0 24 24" fill="none">
                <path d="M12 20.5C12 20.5 4.5 15.2 4.5 9.8C4.5 7 6.7 4.8 9.3 4.8C10.8 4.8 11.6 5.6 12 6.4C12.4 5.6 13.2 4.8 14.7 4.8C17.3 4.8 19.5 7 19.5 9.8C19.5 15.2 12 20.5 12 20.5Z" fill="currentColor" opacity="0.45" />
              </svg>
              <svg className="act5-letter__spark act5-letter__spark--3" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L13.5 9.5L21 11L13.5 12.5L12 20L10.5 12.5L3 11L10.5 9.5L12 2Z" fill="currentColor" opacity="0.5" />
              </svg>
              <svg className="act5-letter__spark act5-letter__spark--4" viewBox="0 0 24 24" fill="none">
                <path d="M12 20.5C12 20.5 4.5 15.2 4.5 9.8C4.5 7 6.7 4.8 9.3 4.8C10.8 4.8 11.6 5.6 12 6.4C12.4 5.6 13.2 4.8 14.7 4.8C17.3 4.8 19.5 7 19.5 9.8C19.5 15.2 12 20.5 12 20.5Z" fill="currentColor" opacity="0.48" />
              </svg>
              <svg className="act5-letter__spark act5-letter__spark--5" viewBox="0 0 24 24" fill="none">
                <path d="M12 20.5C12 20.5 4.5 15.2 4.5 9.8C4.5 7 6.7 4.8 9.3 4.8C10.8 4.8 11.6 5.6 12 6.4C12.4 5.6 13.2 4.8 14.7 4.8C17.3 4.8 19.5 7 19.5 9.8C19.5 15.2 12 20.5 12 20.5Z" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              <svg className="act5-letter__spark act5-letter__spark--6" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L13.6 9.4L21 11L13.6 12.6L12 20L10.4 12.6L3 11L10.4 9.4L12 2Z" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </div>

            {/* Self-drawing scroll-linked botanical ink vine + travelling heart bead */}
            <div className="act5-letter__vine-wrap" aria-hidden="true">
              <svg
                className="act5-letter__vine"
                viewBox="0 0 36 1000"
                preserveAspectRatio="none"
                fill="none"
              >
                <path
                  className="act5-letter__vine-track"
                  d="M18 0 C29 90, 7 180, 18 270 C29 360, 7 460, 18 560 C29 660, 7 760, 18 855 C26 925, 12 965, 18 1000"
                />
                <path
                  className="act5-letter__vine-draw"
                  d="M18 0 C29 90, 7 180, 18 270 C29 360, 7 460, 18 560 C29 660, 7 760, 18 855 C26 925, 12 965, 18 1000"
                />
                <path className="act5-letter__vine-node act5-letter__vine-node--1" d="M18 276C18 276 11 271 11 266.8C11 264.6 12.7 263 14.8 263C16.1 263 17.3 263.7 18 264.6C18.7 263.7 19.9 263 21.2 263C23.3 263 25 264.6 25 266.8C25 271 18 276 18 276Z" />
                <path className="act5-letter__vine-node act5-letter__vine-node--2" d="M18 566C18 566 11 561 11 556.8C11 554.6 12.7 553 14.8 553C16.1 553 17.3 553.7 18 554.6C18.7 553.7 19.9 553 21.2 553C23.3 553 25 554.6 25 556.8C25 561 18 566 18 566Z" />
                <path className="act5-letter__vine-node act5-letter__vine-node--3" d="M18 861C18 861 11 856 11 851.8C11 849.6 12.7 848 14.8 848C16.1 848 17.3 848.7 18 849.6C18.7 848.7 19.9 848 21.2 848C23.3 848 25 849.6 25 851.8C25 856 18 861 18 861Z" />
              </svg>
              <span className="act5-letter__runner" />
            </div>

            <div className="act5-letter__head">
              <span className="act5-letter__kicker font-meta">
                Final Note &bull; Vol. 25.12
              </span>
              <span className="act5-letter__date font-literary">
                December 25, 2026
              </span>
            </div>

            <h2 className="act5-letter__salutation font-editorial">
              Happpyyyy birthdayyyyy bhanuuuu 😭🌸🩷
            </h2>

            <div className="act5-letter__body font-literary">
              <p className="act5-letter__lead font-literary">
                I lovveee youuu babyyyyyyyy🥹 Mera chhota sa babyy 23 saal ka hogyaa mujhe believe
                hi nhi ho rhaaa😭 I know i told you this so many times but i love it when
                you&apos;re 2 years older than me🤭😝 ekdam mommmyyyyyy vibes aati h tab, vaise toh
                vo pure time hi aati h kyuki tu daant bhi toh deti h naaa mujhe🥺
              </p>

              <p className="act5-letter__para">
                But aaj it&apos;s your day and i want you to be the happpiiessttt not only today
                but everyday 😭🩷. I swear babyy the way you made me feel on my bday I won&apos;t
                ever forget that it was such a beautiful day only cause of you vrna agar tu nhi
                hoti toh mera mann bhi nhi krta shayad ghar se nikalne ka bhi and I&apos;m so
                grateful to you for that💋💋
              </p>

              <div className="act5-letter__divider" aria-hidden="true">
                <svg viewBox="0 0 240 24" fill="none">
                  <path className="act5-letter__divider-line" d="M8 12 H96" pathLength="1" />
                  <path className="act5-letter__divider-line" d="M232 12 H144" pathLength="1" />
                  <path
                    className="act5-letter__divider-mark"
                    d="M120 18.5C120 18.5 113.5 13.9 113.5 9.6C113.5 7.4 115.3 5.7 117.4 5.7C118.7 5.7 119.5 6.4 120 7.1C120.5 6.4 121.3 5.7 122.6 5.7C124.7 5.7 126.5 7.4 126.5 9.6C126.5 13.9 120 18.5 120 18.5Z"
                  />
                </svg>
              </div>

              <p className="act5-letter__para">
                Bhawna maine kabhi sapne m bhi nhi socha tha jab tujhe phli baar aiesec m dekha tha
                ki iss ladki k bina kuch karna yaaa kahi jaana acchhaa nhi lagega ek dedh saal baad
                mujhe 😭😂 I thought ki aree that&apos;s a prettyy girl 👀 But aisa bilkul nhi
                socha tha ki she&apos;s gonna be my girl soon 😌👀
              </p>

              <p className="act5-letter__para">
                Phir jab tujhe pichle saal dandiya m dekha toh aise kuch toh hua mujhe ki yrrrrr
                she&apos;s way too gorgeous and dammnn cute 😭🌸 Ab yeee baat tu maanti nhi h but
                tune bhi mujhe dekha thaa😭eye contact hua tha apna kayi baar
                {'\n'}Phir agle din vaapis saath m dandiya or uss din toh or sundar lag rhi thi
                {'\n'}Phir mera terko khaane k liye baar baar rokna 🤭
                {'\n'}And I am so grateful that maine tujhse vo patasi k baare m pucha or apna vo
                plan bana chaahe tune 2 baar mana bhi kiya😂😂
              </p>

              <p className="act5-letter__para">
                But uske baad se jo attachment hona chaalu hua h mujhe tujhse I can&apos;t explain
                that in words ki vo achanak se kya hua ki teri taraf khichta hi chala gya m
                lagataar 😭🌸🧿
                {'\n'}Rozzz rozzz terse milne ka mann krna
                {'\n'}Tujhe dekhu toh dekhte hi rehna
                {'\n'}Baat krne ko tadapna
                {'\n'}Hug krne k liye tarasna
              </p>

              <p className="act5-letter__para">
                Phir mere exams m padhne ki bajaaye late tak terse snap p baat krna
                {'\n'}Unn snap ki convo m itne mixed signals the ki m har 15 min m confuse hota tha
                ki isko m pasand hu yaa creep lag rha hu😂🤣
                {'\n'}Mera tujhe mommy bolke chidhaana phir tera mujhe or hints dena
                {'\n'}Sapat bol diya tha jab teri toh fatt gyi thi ki shit isne toh bol diyaaa😭🤌
              </p>

              <p className="act5-letter__para">
                Vo play se aate time vaale eye contact 👀🤌🌸🧿
                {'\n'}Play m tere saath rehna
                {'\n'}Tujhe jkk k bahaar godi m uthaana
                {'\n'}Ghar chorne se phle teri kamar pakadna or ekdam lips close laana but kiss nhi
                kiya tha tab bhi
                {'\n'}Phir mele vaale din tera darr k mere paas ajaana 😝😝
                {'\n'}Or bike p yaad h maine kitni himmat krne tere thighs pakad k tujhe aage
                kheench liya tha while you were playing act fool👀😋
              </p>

              <p className="act5-letter__para">
                Sardi ki vo subah jab jal mehal k saamne baithe the, meri bike p apan dono k
                helmets woowww
                {'\n'}Phir tera mujhse shart lagaana ki 10 sec lap m baithne p kuch feel nhi hoga
                tujhe
                {'\n'}We both know how that turned out👀🫦
              </p>

              <div className="act5-letter__divider" aria-hidden="true">
                <svg viewBox="0 0 240 24" fill="none">
                  <path className="act5-letter__divider-line" d="M8 12 H96" pathLength="1" />
                  <path className="act5-letter__divider-line" d="M232 12 H144" pathLength="1" />
                  <path
                    className="act5-letter__divider-mark act5-letter__divider-mark--star"
                    d="M120 3.5L121.9 10.1L128.5 12L121.9 13.9L120 20.5L118.1 13.9L111.5 12L118.1 10.1L120 3.5Z"
                  />
                </svg>
              </div>

              <p className="act5-letter__para">
                Phir aata h 10 December, the day jab maine tere tution ki chutti karwaayi thi and we
                kissed for the first time🤌🌸
                {'\n'}It was easily one of the best days of my life
                {'\n'}Experiencing the softness and tenderness of your lips ohh god🫦
                {'\n'}I could never forget that day and mansarovar plaza🧿
                {'\n'}Lekin tab bhi apan n ek dusre ko feelings confess thodi kari thi 😂😂
              </p>

              <p className="act5-letter__para">
                Phir 15 jan ko jab maine tujhse puch hi liya tha ki will you be my girlfriend
                bhawna😭
                {'\n'}I know i jumped the gun mujhe thoda acchhee se puchna chaahiye tha but i
                don&apos;t have any regrets🧿
                {'\n'}I really loved celebrating the entire valentine&apos;s week with you for the
                first time
                {'\n'}It was such a cute little week
                {'\n'}But the highlight was obviously 11 feb
                {'\n'}Jab didi ki friend ki shaadi m gye the or aate time i stopped the car and
                proposed to you beech raste m with ok jaanu playing on the speakers 🤌🤌🤌🤌😭😭😭😭
                {'\n'}You were not at all expecting that i could see that on your face🌸
              </p>

              <p className="act5-letter__para">
                Uske baad se toh kuch bhi ho apan n saath m hi banaaya h chaahe diwali ho holi ho
                ya even rakhi yaaa koi event yaaa concert we&apos;ve been together almost every day
                from the past year and i couldn&apos;t be happier 😌😌
                {'\n'}Sach batau bhawna aaj tak mujhe tere jaisa naaa kisi n samjha h naaa m chaahta
                hu koi samjhe
                {'\n'}I only want to be known fully by you and you alone🥺
              </p>

              <p className="act5-letter__para">
                And I love every little thing about you my bhanu
                {'\n'}Be it your light brown eyes
                {'\n'}Or your dark brown hair
                {'\n'}Yaaa teri chhoti si naak💋
                {'\n'}Or those juicy lips
                {'\n'}The way you dance whenever you&apos;re happy or eat something good
                {'\n'}The way you call yourself chhota momo
                {'\n'}Tera tutla k mujhse baat krna
                {'\n'}Tere saath babu shona krna bhi cringe nhi h it&apos;s like a therapy to me
                {'\n'}Chaahe tera mere baal khichna ho yaaa meri ungliya kaatna
                {'\n'}Chaahe tera bacchhee ki tarah zidd krna ho yaaa ek movie 3 baar m dekhna
                {'\n'}I love every thing that&apos;s related to you or about you
                {'\n'}You are the final boss of my love life🌸
                {'\n'}You are the final boss of me 😌
              </p>

              <p className="act5-letter__para">
                I wanna travel the world with you bhawna
                {'\n'}I wanna be there for you whenever you feel low or tera mood kharaab ho
                {'\n'}I wanna live the rest of my life with you
                {'\n'}I wanna grow old with you
                {'\n'}I wanna go to family functions with you on my arm as my wife or maalkin
                {'\n'}I wanna be a joru ka gulaam for you
                {'\n'}I wanna hug you every night to sleep
                {'\n'}I wanna kiss you when you&apos;re being childish
                {'\n'}I wanna irritate you to the point you start pulling my hair or start beating me
                {'\n'}I wanna climb under your skin and live there
              </p>

              <p className="act5-letter__para">
                Or bhawna m jaanta hu ki tujhe lagta h ki you&apos;re not easy to love but let me
                tell you babyy loving you is like breathing
                {'\n'}I don&apos;t know when i started doing it but i know that i can&apos;t stop no
                matter what
                {'\n'}I need it to stay sane
                {'\n'}I need you to stay sane
              </p>

              <div className="act5-letter__divider act5-letter__divider--finale" aria-hidden="true">
                <svg viewBox="0 0 240 26" fill="none">
                  <path className="act5-letter__divider-line" d="M6 13 H88" pathLength="1" />
                  <path className="act5-letter__divider-line" d="M234 13 H152" pathLength="1" />
                  <path className="act5-letter__divider-mark" d="M104 13L106 10.2L108.8 13L106 15.8L104 13Z" />
                  <path className="act5-letter__divider-mark" d="M136 13L134 10.2L131.2 13L134 15.8L136 13Z" />
                  <path
                    className="act5-letter__divider-mark"
                    d="M120 20C120 20 112.6 14.8 112.6 9.8C112.6 7.3 114.6 5.4 117 5.4C118.5 5.4 119.4 6.2 120 7.1C120.6 6.2 121.5 5.4 123 5.4C125.4 5.4 127.4 7.3 127.4 9.8C127.4 14.8 120 20 120 20Z"
                  />
                </svg>
              </div>

              <p className="act5-letter__para act5-letter__finale">
                You&apos;re my sanity
                {'\n'}You&apos;re my desire
                {'\n'}You&apos;re my inspiration
                {'\n'}You&apos;re my hero
                {'\n'}You&apos;re my obsession
                {'\n'}You&apos;re the tesseract to my loki
                {'\n'}You&apos;re the peggy to my captain
                {'\n'}You&apos;re the natasha to my banner
                {'\n'}You&apos;re the wanda to my vision
                {'\n'}You&apos;re the mikasa to my eren
                {'\n'}You&apos;re my everything bhawna and I promise I&apos;ll never ever ever leave
                you nor let you ever leave mee🥺🩷🧿
              </p>
            </div>

            <div className="act5-letter__signoff">
              <div className="act5-letter__crest" aria-hidden="true">
                <svg viewBox="0 0 64 64" fill="none">
                  <circle className="act5-letter__crest-ring" cx="32" cy="32" r="24" pathLength="1" />
                  <circle className="act5-letter__crest-pulse" cx="32" cy="32" r="24" />
                  <path
                    className="act5-letter__crest-heart"
                    d="M32 43.5C32 43.5 19.5 34.8 19.5 25.8C19.5 21.8 22.6 18.8 26.4 18.8C29 18.8 30.8 20.1 32 22C33.2 20.1 35 18.8 37.6 18.8C41.4 18.8 44.5 21.8 44.5 25.8C44.5 34.8 32 43.5 32 43.5Z"
                  />
                </svg>
              </div>
              <span
                className="act5-letter__signature font-handwritten"
                onAnimationEnd={(e) => {
                  if (e.target === e.currentTarget) releasePetals('fall');
                }}
              >
                Yours, always{' '}
                <Heart size={15} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span className="act5-letter__nickname font-handwritten">
                Chunnuu
              </span>
            </div>
          </article>

          {/* Vintage Thermal Receipt */}
          <aside
            ref={receiptColRef}
            className="act5-receipt-col act5-receipt-col--scroll"
            aria-label="Keepsake Thermal Receipt"
          >
            <div className="act5-receipt-slot" aria-hidden="true" />
            <div className="act5-receipt" data-testid="keepsake-receipt">
              <div className="act5-receipt__header">
                <p className="act5-receipt__brand">THE BHONDU EDIT</p>
                <p className="act5-receipt__sub">
                  OFFICIAL SUMMARY OF BHONDU&apos;S YEAR
                </p>
                <p className="act5-receipt__sub">
                  VOL. 25.12 &bull; COLLECTOR&apos;S RECEIPT
                </p>
              </div>

              <hr className="act5-receipt__rule" />

              <div className="act5-receipt__rows">
                {staticLines.map((line) => (
                  <div key={line.label} className="act5-receipt__row">
                    <span className="act5-receipt__key">{line.label}</span>
                    <span className="act5-receipt__val">{line.value}</span>
                  </div>
                ))}
              </div>

              <hr className="act5-receipt__rule" />

              <div className="act5-receipt__rows">
                {sessionLines.map((line) => (
                  <div key={line.label} className="act5-receipt__row">
                    <span className="act5-receipt__key">{line.label}</span>
                    <span className="act5-receipt__val">{line.value}</span>
                  </div>
                ))}
              </div>

              <hr className="act5-receipt__rule" />

              <div className="act5-receipt__footer">
                <div className="act5-receipt__barcode" aria-hidden="true">
                  {BARCODE_WEIGHTS.map((weight, idx) => (
                    <span
                      key={idx}
                      className="act5-receipt__bar"
                      style={{
                        width: `${weight * 2}px`,
                        height: idx % 5 === 0 ? '36px' : '28px',
                      }}
                    />
                  ))}
                </div>
                <span className="act5-receipt__code">
                  2512-1102-BHONDU-2026
                </span>
                <p className="act5-receipt__thanks">
                  NO RETURNS &bull; ONLY KEEPSAKES
                </p>
              </div>
            </div>

            <button
              type="button"
              className="ed-btn act5-download-btn"
              onClick={handleDownloadReceipt}
              disabled={isDownloading}
              data-testid="download-receipt-btn"
            >
              {isDownloading ? (
                <Receipt size={15} aria-hidden="true" />
              ) : (
                <Download size={15} aria-hidden="true" />
              )}
              {isDownloading
                ? 'Rendering Keepsake...'
                : 'Save Keepsake Receipt (.PNG)'}
            </button>
          </aside>
        </div>
      </div>
    </section>
  );
}
