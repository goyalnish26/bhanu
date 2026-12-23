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
import ScrollMotionSection from '../ScrollMotionSection';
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
            <div className="act5-letter__head">
              <span className="act5-letter__kicker font-meta">
                Final Note &bull; Vol. 25.12
              </span>
              <span className="act5-letter__date font-literary">
                December 25, 2026
              </span>
            </div>

            <h2 className="act5-letter__salutation font-editorial">
              Hey Bhondu,
            </h2>

            <p className="act5-letter__lead font-literary">
              AIESEC wala blindfold game jisme tujhe bilkul idea nhi tha ki wo main tha, Pushkar
              ke chips, first date pe golgappe, dost ki bike pe practice, Jal Mahal ke paas pillar
              pe baithna, shared earphones pe &ldquo;OK Jaanu&rdquo;, aur Feb 11 ko gaadi ke paas
              bouquet. Ye sab yaadein mere liye bht special h, sirf teri wajah se.
            </p>

            <div className="act5-letter__placeholder">
              <p className="act5-letter__placeholder-tag font-meta">
                [PLACEHOLDER: Final Personal Birthday Letter]
              </p>
              <p className="act5-letter__placeholder-body font-literary">
                Drop your personal birthday letter for her right here in{' '}
                <code>src/components/acts/Act5CinemaFinale.tsx</code> before
                you send this to her.
              </p>
            </div>

            <div className="act5-letter__signoff">
              <span className="act5-letter__closing font-literary">
                Always with extra-spicy chutney &amp; dumb doggo songs,
              </span>
              <span
                className="act5-letter__signature font-handwritten"
                onAnimationEnd={(e) => {
                  if (e.target === e.currentTarget) releasePetals('fall');
                }}
              >
                Yours, always{' '}
                <Heart size={15} strokeWidth={1.8} aria-hidden="true" />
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

        {/* 4. Single Quiet Closing Frame (instead of a heavy photo dump) */}
        <ScrollMotionSection as="footer" className="act5-closing-snap" ariaLabel="Closing Mirror Snapshot">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveMirrorGreen.key}
            kind="image"
            label={MEDIA_SLOTS.archiveMirrorGreen.label}
            src={MEDIA_SLOTS.archiveMirrorGreen.src}
            aspectRatio="3 / 4"
            objectPosition="center 26%"
            dark
            caption="Michael movie k baad Midori."
          />
          <div className="ed-interlude__copy">
            <span className="ed-meta-label" style={{ color: '#F3C6D3' }}>
              Midori Cafe • End Frame
            </span>
            <h2 className="ed-interlude__title" style={{ color: '#FBF5EE' }}>
              Ramen, Toast &amp; Happy Dance
            </h2>
            <p className="ed-interlude__body" style={{ color: 'rgba(251, 245, 238, 0.8)' }}>
              Michael dekhne k baad seedha Midori gye the. Mushroom ramen aur open toast dono ekdam
              killer the (wahi kha k kiya tha tune wo happy dance). Happy Birthday Bhondu.
            </p>
          </div>
        </ScrollMotionSection>
      </div>
    </section>
  );
}
