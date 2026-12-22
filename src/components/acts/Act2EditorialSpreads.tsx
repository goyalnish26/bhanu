import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Film,
  Sparkles,
  Star,
} from 'lucide-react';
import { Loupe, Riffle } from '@lucasmarkes/hairline/react';
import { MEDIA_SLOTS } from '../../config/mediaManifest';
import { useEditorial } from '../../context/EditorialContext';
import {
  useElementScrollProgress,
  usePointerParallax,
  useStickyScrollTrack,
} from '../../hooks/useScrollProgress';
import PlaceholderSlot from '../PlaceholderSlot';
import '../../styles/acts23.css';

type CommentaryMode = 'vogue' | 'reality';

interface CollageItem {
  id: string;
  title: string;
  slot: {
    key: string;
    kind: 'image';
    label: string;
    src: string;
  };
  aspectRatio: string;
  caption: string;
  memoryTitle: string;
  memoryNote: string;
  handwrittenTag: string;
}

const COLLAGE_ITEMS: CollageItem[] = [
  {
    id: 'dandiya',
    title: 'Dandiya Night',
    slot: MEDIA_SLOTS.dandiyaNightPhoto,
    aspectRatio: '3 / 4',
    caption: 'Dandiya Night — where we actually met properly',
    memoryTitle: 'Behind the Lens',
    memoryNote:
      'Meeting properly at Dandiya — pretending we knew what we were doing with the sticks while mostly just looking for an excuse to keep talking all night.',
    handwrittenTag: 'Questionable steps, ten-out-of-ten vibe.',
  },
  {
    id: 'golgappe',
    title: 'First Date: Golgappe',
    slot: MEDIA_SLOTS.firstDateGolgappePhoto,
    aspectRatio: '4 / 5',
    caption: 'Your actual first-date ask: golgappe',
    memoryTitle: 'Behind the Lens',
    memoryNote:
      'Most people suggest some overhyped cafe for a first date. You asked for golgappe. Watching you take extra-teekha pani super seriously was the moment I knew.',
    handwrittenTag: 'Still undefeated as a first date.',
  },
  {
    id: 'bike',
    title: "Friend's Bike Training",
    slot: MEDIA_SLOTS.friendsBikePhoto,
    aspectRatio: '4 / 5',
    caption: "Borrowing a friend's bike because your feet couldn't reach on mine",
    memoryTitle: 'Behind the Lens',
    memoryNote:
      'Because your feet literally refused to reach the ground on my bike, we had to commandeer a friend’s bike for training. Solid determination, mildly terrifying turns.',
    handwrittenTag: 'Short-queen physics wins again.',
  },
];

const TASTING_SCORECARD = [
  { label: 'Taste', value: 'Sweet, rich, properly caramelized' },
  { label: 'Crunch', value: 'Audible from across the room' },
  { label: 'Patience', value: 'Somehow 100% locked in at the stove' },
  { label: 'Final Rating', value: 'Easy 5 / 5 — Instant Happy Dance' },
];

const SANDWICH_STEPS = [
  {
    step: 'Step 01',
    detail:
      'Slice the onions thin and actually take your time browning them in butter until they’re soft, sweet, and golden.',
  },
  {
    step: 'Step 02',
    detail:
      'Toast two thick slices until they have a real crunch — no soggy middle allowed.',
  },
  {
    step: 'Step 03',
    detail:
      'Stack the caramelized onions with warm melted cheese, black pepper, and whatever secret instinct Chef Bhondu uses.',
  },
  {
    step: 'Step 04',
    detail:
      'Take one bite and wait two seconds for the involuntary happy dance.',
  },
];

const TICKET_BARCODE_BARS = [
  { x: 0, w: 3 },
  { x: 5, w: 1.5 },
  { x: 9, w: 4 },
  { x: 15, w: 2 },
  { x: 20, w: 1.5 },
  { x: 24, w: 3.5 },
  { x: 30, w: 2 },
  { x: 34, w: 4 },
  { x: 40, w: 1.5 },
  { x: 44, w: 3 },
  { x: 50, w: 2 },
  { x: 54, w: 1.5 },
  { x: 58, w: 4 },
  { x: 64, w: 2 },
  { x: 69, w: 3 },
  { x: 74, w: 1.5 },
  { x: 78, w: 3.5 },
  { x: 84, w: 2 },
  { x: 88, w: 4 },
];

export default function Act2EditorialSpreads() {
  const { setCurrentAct, showToast } = useEditorial();
  const [commentaryMode, setCommentaryMode] = useState<CommentaryMode>('vogue');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({
    dandiya: false,
    golgappe: false,
    bike: false,
  });

  const heroRef = useRef<HTMLElement | null>(null);
  const aiesecRef = useRef<HTMLElement | null>(null);
  const firstsSectionRef = useRef<HTMLElement | null>(null);
  const collageTrackRef = useRef<HTMLDivElement | null>(null);
  const collageViewportRef = useRef<HTMLDivElement | null>(null);
  const collageRailRef = useRef<HTMLDivElement | null>(null);
  const chefRef = useRef<HTMLElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);

  const lastStickyPRef = useRef<number>(0);
  const manualBiasRef = useRef<number>(0);
  const stopsRef = useRef<number[]>([0, 0.333, 0.667, 1]);
  const glideTimerRef = useRef<number | null>(null);

  const [isArrowGliding, setIsArrowGliding] = useState(false);
  const [railUi, setRailUi] = useState<{
    canPrev: boolean;
    canNext: boolean;
    activeStop: number;
  }>({
    canPrev: false,
    canNext: true,
    activeStop: 0,
  });

  const applyRailProgress = useCallback((stickyP: number) => {
    lastStickyPRef.current = stickyP;
    const raw = stickyP + manualBiasRef.current;
    if (raw < 0) {
      manualBiasRef.current = -stickyP;
    } else if (raw > 1) {
      manualBiasRef.current = 1 - stickyP;
    }

    const railP = Math.max(0, Math.min(1, stickyP + manualBiasRef.current));
    collageTrackRef.current?.style.setProperty('--rail-p', railP.toFixed(4));

    const stops = stopsRef.current;
    let closestIdx = 0;
    let closestDist = Infinity;
    for (let i = 0; i < stops.length; i += 1) {
      const dist = Math.abs(railP - stops[i]);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }

    const nextCanPrev = railP > 0.015;
    const nextCanNext = railP < 0.985;

    setRailUi((prev) => {
      if (
        prev.canPrev === nextCanPrev &&
        prev.canNext === nextCanNext &&
        prev.activeStop === closestIdx
      ) {
        return prev;
      }
      return {
        canPrev: nextCanPrev,
        canNext: nextCanNext,
        activeStop: closestIdx,
      };
    });
  }, []);

  useElementScrollProgress(heroRef, { start: 0.96, end: 0.12 });
  useElementScrollProgress(aiesecRef, { start: 0.94, end: 0.2 });
  usePointerParallax(aiesecRef);
  useElementScrollProgress(firstsSectionRef, { start: 0.94, end: 0.18 });
  useStickyScrollTrack(collageTrackRef, 68, 0.14, applyRailProgress);
  useElementScrollProgress(chefRef, { start: 0.94, end: 0.2 });
  usePointerParallax(chefRef);
  useElementScrollProgress(footerRef, { start: 0.96, end: 0.45 });

  useEffect(() => {
    const viewport = collageViewportRef.current;
    const rail = collageRailRef.current;
    const track = collageTrackRef.current;
    if (!viewport || !rail || !track) return;

    const measure = () => {
      const maxTravel = Math.max(0, rail.scrollWidth - viewport.clientWidth);
      track.style.setProperty('--rail-max-x', `${maxTravel}px`);

      if (maxTravel > 0) {
        const children = Array.from(rail.children) as HTMLElement[];
        const computedStops = children.map((child, idx) => {
          if (idx === 0) return 0;
          if (idx === children.length - 1) return 1;
          return Math.min(1, Math.max(0, child.offsetLeft / maxTravel));
        });
        if (computedStops.length >= 2) {
          stopsRef.current = computedStops;
        }
      }

      applyRailProgress(lastStickyPRef.current);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(viewport);
    ro.observe(rail);

    return () => {
      ro.disconnect();
    };
  }, [applyRailProgress]);

  useEffect(() => {
    return () => {
      if (glideTimerRef.current !== null) {
        window.clearTimeout(glideTimerRef.current);
      }
    };
  }, []);

  const jumpToRailProgress = (targetP: number) => {
    const clamped = Math.max(0, Math.min(1, targetP));
    manualBiasRef.current = clamped - lastStickyPRef.current;

    setIsArrowGliding(true);
    if (glideTimerRef.current !== null) {
      window.clearTimeout(glideTimerRef.current);
    }
    glideTimerRef.current = window.setTimeout(() => {
      setIsArrowGliding(false);
      glideTimerRef.current = null;
    }, 460);

    applyRailProgress(lastStickyPRef.current);
  };

  const handleStepRail = (direction: -1 | 1) => {
    const currentRailP = Math.max(
      0,
      Math.min(1, lastStickyPRef.current + manualBiasRef.current),
    );
    const stops = stopsRef.current;

    if (direction < 0) {
      const prevStops = stops.filter((s) => s < currentRailP - 0.04);
      const target = prevStops.length > 0 ? prevStops[prevStops.length - 1] : 0;
      jumpToRailProgress(target);
      return;
    }

    const nextStop = stops.find((s) => s > currentRailP + 0.04);
    jumpToRailProgress(nextStop ?? 1);
  };

  const toggleCard = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCommentarySwitch = (mode: CommentaryMode) => {
    setCommentaryMode(mode);
    if (mode === 'reality') {
      showToast('Director’s Reality Mode unlocked: zero filter.');
    }
  };

  const handleEnterAct3 = () => {
    showToast('Dimming the studio lights for Act III...');
    setCurrentAct(3);
  };

  return (
    <section className="act2-spreads act-container" aria-label="Act 2 — Behind the Lens">
      {/* Running Editorial Folio */}
      <div className="spread-folio">
        <span>ACT II — BEHIND THE LENS</span>
        <span>VOL. 25.12 • DEC 25, 2026</span>
      </div>

      {/* Lead Display Header */}
      <header ref={heroRef} className="spread-hero spread-hero--scroll">
        <div className="spread-watermark font-editorial" aria-hidden="true">
          II
        </div>
        <div className="spread-hero__row">
          <div className="spread-hero__copy">
            <h1 className="spread-hero-title">
              Before We Were Actually &ldquo;Us&rdquo;
            </h1>
            <p className="spread-hero-deck">
              Looking back, it&apos;s honestly funny how many random moments lined up before either
              of us admitted what was going on — a blindfolded game, drunk chips in Pushkar, a
              borrowed bike, and the best onion sandwich ever made.
            </p>
          </div>
          <div className="spread-hero__figure" title="Hover or use arrow keys to riffle through the cards">
            <Riffle
              play
              intensity={0.65}
              theme="light"
              label="Interactive archival card tray beside Act 2 headline"
              className="spread-hero-hairline"
            />
          </div>
        </div>
      </header>

      {/* ===================================================================
          SPREAD 1: AIESEC FORESHADOWING + COMMENTARY + PUSHKAR CLIPPING
         =================================================================== */}
      <article
        ref={aiesecRef}
        className="spread-section spread-scroll-aiesec"
        aria-labelledby="spread-aiesec-title"
      >
        <div className="spread-watermark font-editorial" aria-hidden="true">
          01
        </div>
        <div className="spread-section-header editorial-split-head">
          <div>
            <h2 id="spread-aiesec-title" className="spread-section-title">
              The AIESEC Blindfold Moment
            </h2>
            <p className="spread-section-sub">
              Proof that we were standing right next to each other way before you even knew who I was.
            </p>
          </div>
          <Loupe
            play
            intensity={0.65}
            theme="light"
            label="Interactive magnifying loupe over ruled sheet"
            className="hairline-figure"
          />
        </div>

        <div className="aiesec-grid">
          {/* Left: Video Plate */}
          <div className="aiesec-plate">
            <PlaceholderSlot
              slotKey={MEDIA_SLOTS.aiesecBlindfoldVideo.key}
              kind={MEDIA_SLOTS.aiesecBlindfoldVideo.kind}
              label={MEDIA_SLOTS.aiesecBlindfoldVideo.label}
              src={MEDIA_SLOTS.aiesecBlindfoldVideo.src}
              aspectRatio="16 / 10"
              caption="Exhibit A: Blindfolded Onboarding — Day Zero"
            />
            <div className="aiesec-plate-meta ed-meta-label">
              <span>
                <Film size={13} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                UNSCRIPTED ORIGIN REEL
              </span>
              <span>AIESEC ONBOARDING ARCHIVE</span>
            </div>
          </div>

          {/* Right: Director's Commentary Toggle + Pushkar Broadsheet Clipping */}
          <div className="aiesec-commentary-col">
            <div>
              <div
                className="commentary-toggle-bar"
                role="tablist"
                aria-label="Director's Commentary Mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={commentaryMode === 'vogue'}
                  className={`commentary-tab ${commentaryMode === 'vogue' ? 'is-active' : ''}`}
                  onClick={() => handleCommentarySwitch('vogue')}
                >
                  <Sparkles size={13} />
                  Vogue Mode
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={commentaryMode === 'reality'}
                  className={`commentary-tab ${commentaryMode === 'reality' ? 'is-active' : ''}`}
                  onClick={() => handleCommentarySwitch('reality')}
                >
                  <Eye size={13} />
                  Reality Mode
                </button>
              </div>

              <div className="commentary-body" key={commentaryMode}>
                {commentaryMode === 'vogue' ? (
                  <div>
                    <blockquote className="commentary-vogue-quote">
                      &ldquo;Two people crossing paths during AIESEC onboarding before either of us
                      knew how big a deal it would turn out to be.&rdquo;
                    </blockquote>
                    <p className="commentary-vogue-copy editorial-dropcap">
                      Shot right in the middle of AIESEC onboarding chaos — looking back at this
                      clip now feels surreal knowing everything that came right after it.
                    </p>
                  </div>
                ) : (
                  <div className="commentary-reality">
                    <span className="ed-meta-label">What Actually Happened</span>
                    <p className="commentary-reality-note">
                      &ldquo;Wait… THAT WAS YOU?!&rdquo; — You literally played the blindfolded
                      onboarding game right next to me and didn&apos;t even realize it was me until
                      way later.
                    </p>
                    <p className="commentary-reality-footnote">
                      Zero detective instincts. Truly classic Bhondu energy from day zero.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Broadsheet News Clipping: Pushkar Pool Party Chips Incident */}
            <aside className="pushkar-clipping" aria-label="Pushkar Gazette Society Clipping">
              <div className="pushkar-header">
                <span className="pushkar-masthead">The Pushkar Dispatch</span>
                <span className="ed-meta-label">Pool Party • Memory Wipe</span>
              </div>
              <h3 className="pushkar-headline">
                Man Eats Chips Out of Her Hand While Drunk, Forgets Everything Next Day
              </h3>
              <p className="pushkar-copy">
                Pushkar pool party incident: I was completely tipsy, casually eating chips straight
                out of Bhondu&apos;s hand like it was the most normal thing in the world — and then
                totally forgot it happened. Meanwhile you just stood there letting me rob your snacks.
              </p>
              <span className="pushkar-scribble">
                Still owe you an entire jumbo packet of chips for that one.
              </span>
            </aside>
          </div>
        </div>
      </article>

      {/* ===================================================================
          SPREAD 2: AWWWARDS PINNED HORIZONTAL GALLERY — THE FIRSTS & TICKET
         =================================================================== */}
      <article
        ref={firstsSectionRef}
        className="spread-section spread-scroll-firsts"
        aria-labelledby="spread-firsts-title"
      >
        <div className="spread-watermark font-editorial" aria-hidden="true">
          02
        </div>
        <div ref={collageTrackRef} className="act2-horiz-track">
          <div className="act2-horiz-sticky">
            <div className="spread-section-header act2-horiz-header">
              <h2 id="spread-firsts-title" className="spread-section-title">
                The Firsts Collage
              </h2>
              <p className="spread-section-sub">
                Scroll or use the side arrows to glide across three photographic plates and one
                movie stub from the &ldquo;just hanging out&rdquo; era.
              </p>
            </div>

            <div className="act2-horiz-stage">
              <button
                type="button"
                className="act2-horiz-nav act2-horiz-nav--prev"
                onClick={() => handleStepRail(-1)}
                disabled={!railUi.canPrev}
                aria-label="Previous exhibition plate"
                data-testid="firsts-prev-btn"
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>

              <div ref={collageViewportRef} className="act2-horiz-viewport">
                <div
                  ref={collageRailRef}
                  className={`act2-horiz-rail ${isArrowGliding ? 'is-arrow-gliding' : ''}`}
                >
                {COLLAGE_ITEMS.map((item, cIdx) => {
                  const isExpanded = Boolean(expandedCards[item.id]);
                  return (
                    <article
                      key={item.id}
                      className="montage-plate act2-horiz-card"
                      style={{ '--card-i': cIdx } as CSSProperties}
                    >
                      <PlaceholderSlot
                        slotKey={item.slot.key}
                        kind={item.slot.kind}
                        label={item.slot.label}
                        src={item.slot.src}
                        aspectRatio={item.aspectRatio}
                        caption={item.caption}
                      />
                      <div className="montage-caption-row">
                        <h3 className="montage-title">{item.title}</h3>
                        <button
                          type="button"
                          className="montage-toggle-btn"
                          aria-expanded={isExpanded}
                          onClick={() => toggleCard(item.id)}
                        >
                          {isExpanded ? 'Hide note' : 'Read note'}
                          {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="montage-note-drawer">
                          <p className="montage-note-text">
                            <strong>{item.memoryTitle}:</strong> {item.memoryNote}
                          </p>
                          <p className="montage-note-hand">{item.handwrittenTag}</p>
                        </div>
                      )}
                    </article>
                  );
                })}

                {/* Retro Cinema Ticket as Final Stop on the Horizontal Rail */}
                <div className="act2-horiz-ticket-wrap">
                  <div
                    className="cinema-ticket"
                    role="figure"
                    aria-label="Retro Cinema Ticket for The Amazing Spider-Man 2"
                  >
                    <div className="ticket-main">
                      <div className="ticket-top-meta">
                        <span>BHONDU BIJOU CINEMAS</span>
                        <span>EARLY MILESTONE</span>
                      </div>
                      <h3 className="ticket-movie-title">The Amazing Spider-Man 2</h3>
                      <div className="ticket-details-grid">
                        <div>
                          <span className="ticket-detail-label">Screen</span>
                          <span className="ticket-detail-val">AUDI 02</span>
                        </div>
                        <div>
                          <span className="ticket-detail-label">Seats</span>
                          <span className="ticket-detail-val">ROW B • 24–25</span>
                        </div>
                        <div>
                          <span className="ticket-detail-label">Status</span>
                          <span className="ticket-detail-val">&ldquo;Not Official Yet&rdquo;</span>
                        </div>
                      </div>
                    </div>
                    <div className="ticket-stub">
                      <span className="ticket-admit">Admit Two</span>
                      <svg
                        width="92"
                        height="34"
                        viewBox="0 0 92 34"
                        fill="none"
                        aria-hidden="true"
                      >
                        {TICKET_BARCODE_BARS.map((bar) => (
                          <rect
                            key={bar.x}
                            x={bar.x}
                            y="0"
                            width={bar.w}
                            height="34"
                            fill="currentColor"
                          />
                        ))}
                      </svg>
                      <span className="ticket-serial">NO. 2512-TASM2</span>
                    </div>
                  </div>

                  <div className="ticket-margin-note" style={{ borderLeft: 'none', paddingLeft: 0, paddingTop: '1rem' }}>
                    <p>
                      &ldquo;Our early kiss during The Amazing Spider-Man 2 — way before we even
                      called anything official, when nobody was pretending we were &lsquo;just hanging
                      out&rsquo; anymore.&rdquo;
                    </p>
                    <span className="ed-meta-label">Pre-Official Milestone</span>
                  </div>
                </div>
              </div>
            </div>

              <button
                type="button"
                className="act2-horiz-nav act2-horiz-nav--next"
                onClick={() => handleStepRail(1)}
                disabled={!railUi.canNext}
                aria-label="Next exhibition plate"
                data-testid="firsts-next-btn"
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="act2-horiz-meter">
              <span className="ed-meta-label">EXHIBITION RAIL</span>
              <div className="act2-horiz-meter__track" aria-hidden="true">
                <div
                  className={`act2-horiz-meter__fill ${isArrowGliding ? 'is-arrow-gliding' : ''}`}
                />
              </div>
              <div className="act2-horiz-stops font-meta" role="group" aria-label="Exhibition stops">
                {(['DANDIYA', 'GOLGAPPE', 'BIKE', 'TASM 2'] as const).map((label, sIdx) => (
                  <button
                    key={label}
                    type="button"
                    className={`act2-horiz-stop-btn ${railUi.activeStop === sIdx ? 'is-active' : ''}`}
                    onClick={() => jumpToRailProgress(stopsRef.current[sIdx] ?? sIdx / 3)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* ===================================================================
          SPREAD 3: CHEF BHONDU FEATURE
         =================================================================== */}
      <article
        ref={chefRef}
        className="spread-section spread-scroll-chef"
        aria-labelledby="spread-chef-title"
      >
        <div className="spread-watermark font-editorial" aria-hidden="true">
          5/5
        </div>
        <div className="spread-section-header">
          <h2 id="spread-chef-title" className="spread-section-title">
            Chef Bhondu
          </h2>
          <p className="spread-section-sub">
            An completely biased, 100% honest review of your cooking — especially that onion
            sandwich.
          </p>
        </div>

        <div className="chef-spread">
          <div className="chef-photo-col">
            <PlaceholderSlot
              slotKey={MEDIA_SLOTS.cookingSandwichPhoto.key}
              kind={MEDIA_SLOTS.cookingSandwichPhoto.kind}
              label={MEDIA_SLOTS.cookingSandwichPhoto.label}
              src={MEDIA_SLOTS.cookingSandwichPhoto.src}
              aspectRatio="4 / 5"
              caption="Signature Dish: Caramelized Onion Sandwich"
            />
            <div className="chef-rating-bar" aria-label="5 out of 5 Michelin Stars">
              <span className="chef-rating-stars" aria-hidden="true">
                <Star size={14} fill="currentColor" />
                <Star size={14} fill="currentColor" />
                <Star size={14} fill="currentColor" />
                <Star size={14} fill="currentColor" />
                <Star size={14} fill="currentColor" />
              </span>
              <span className="ed-meta-label">House Rating</span>
              <span className="chef-rating-score">5 / 5</span>
            </div>
          </div>

          <div>
            <h3 className="chef-dish-title">
              Your 5/5 Caramelized Onion Sandwich
            </h3>
            <p className="chef-prose editorial-dropcap">
              Forget fancy restaurant plates. Nothing beats watching you properly lock in at the
              stove and turn simple onions into something golden, sweet, and ridiculously good
              between crisp toasted bread. Easy 5/5 every single time — plus an automatic happy
              dance right after the first bite.
            </p>

            <div className="tasting-scorecard" role="table" aria-label="Tasting Scorecard">
              {TASTING_SCORECARD.map((row) => (
                <div className="tasting-row" role="row" key={row.label}>
                  <span className="ed-meta-label" role="rowheader">
                    {row.label}
                  </span>
                  <span className="tasting-value" role="cell">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="ed-meta-label">Official Kitchen Protocol</div>
            <ol className="recipe-steps">
              {SANDWICH_STEPS.map((item, rIdx) => (
                <li
                  key={item.step}
                  className="recipe-step"
                  style={{ '--step-i': rIdx } as CSSProperties}
                >
                  <span className="ed-meta-label">{item.step}</span>
                  <span>{item.detail}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </article>

      {/* ===================================================================
          ACT 2 -> ACT 3 CTA
         =================================================================== */}
      <footer ref={footerRef} className="act-transition-footer act-transition-footer--scroll">
        <h3 className="act-transition-heading">
          Okay, Jokes Aside — Let&apos;s Turn the Lights Low.
        </h3>
        <p className="act-transition-sub">
          Moving from all our chaos into the quieter, softer evenings I never want to forget.
        </p>
        <button type="button" className="act-cta-btn" onClick={handleEnterAct3}>
          Dim the Lights — Enter Act III
          <ArrowRight size={15} />
        </button>
      </footer>
    </section>
  );
}
