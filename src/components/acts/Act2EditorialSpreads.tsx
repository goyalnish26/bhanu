import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Film,
  Maximize2,
  Star,
  X,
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
import ScrollMotionSection from '../ScrollMotionSection';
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
    title: 'Dandiya Night: Year One',
    slot: MEDIA_SLOTS.dandiyaNightPhoto,
    aspectRatio: '3 / 4',
    caption: 'Jab baat cheet bhi nhi thi, aur m tabhi se pighal gaya tha.',
    memoryTitle: 'Scene kya tha',
    memoryNote:
      'Pichle saal Dandiya m baat tak nhi hoti thi, phir bhi tujhe dekh k bold ho gaya tha m. Ghar jaate time rukne ko bol rha tha, ab soch k khud pe hasi aati h 😂😂',
    handwrittenTag: 'Shuruat hi desperate si thi meri.',
  },
  {
    id: 'dandiya-two',
    title: 'Dandiya Night: Year Two',
    slot: MEDIA_SLOTS.dandiyaYearTwoPhoto,
    aspectRatio: '3 / 4',
    caption: 'Is saal waala Dandiya (upgrade dekh rhi h?)',
    memoryTitle: 'Ek saal ka glow up',
    memoryNote:
      'Pichle saal rukne k liye bol rha tha. Is saal seedha tere saath khada hoke photos le rha hu, character development toh dekho.',
    handwrittenTag: 'Manifestation work kr gaya.',
  },
  {
    id: 'bike',
    title: 'Front Seat Privilege',
    slot: MEDIA_SLOTS.friendsBikePhoto,
    aspectRatio: '3 / 4',
    caption: 'Zidd krke bike p aage baithi thi, aur teri dost n pakad liya.',
    memoryTitle: 'VIP seat',
    memoryNote:
      'Pehle hi clear kr du, ye koi training nhi thi. Tujhe bss bike p aage baithna tha toh bitha diya, fuel tank p baith k full maje.',
    handwrittenTag: 'Chauffeur hoon tera ya kya.',
  },
  {
    id: 'bike-helmets',
    title: 'Same Day, Full Safety',
    slot: MEDIA_SLOTS.bikeHelmetsPhoto,
    aspectRatio: '3 / 4',
    caption: 'Same din, full helmet... jaise highway trip p nikal rhe hon.',
    memoryTitle: 'Ride check',
    memoryNote:
      'Dono n helmets aise lagaye h jaise Ladakh jaana ho, jabki ghoom ghaam yahin aas paas hi rhi thi.',
    handwrittenTag: 'Road safety ambassadors.',
  },
  {
    id: 'tasm2',
    title: 'TASM 2 Movie Day',
    slot: MEDIA_SLOTS.tasm2MoviePhoto,
    aspectRatio: '3 / 4',
    caption: 'GT ka kids hall aur tera exact height twin.',
    memoryTitle: 'Height check',
    memoryNote:
      'TASM 2 ki ticket bhi mili toh GT k kids waale hall m (audience match kr rhi thi na teri). Aur bahar ye soft toy bhi lagbhag teri height ka tha, bohot cute laga yrr.',
    handwrittenTag: 'Kaafi tough competition tha dono m.',
  },
];

const TASTING_SCORECARD = [
  { label: 'Taste', value: 'Sweet, rich, bilkul sahi caramelized' },
  { label: 'Crunch', value: 'Doosre room se bhi awaaz aati h' },
  { label: 'Patience', value: 'Stove pe khade hoke poora focus' },
  { label: 'Final Rating', value: 'Seedha 5 / 5, happy dance pakka' },
];

const SANDWICH_STEPS = [
  {
    step: 'Step 01',
    detail:
      'Pyaz patle kaat ke butter mein aaram se brown kar jab tak soft aur golden na ho jaayein.',
  },
  {
    step: 'Step 02',
    detail:
      'Do mote bread slices mast crisp toast kar, bilkul soggy nhi hone chahiye.',
  },
  {
    step: 'Step 03',
    detail:
      'Upar se caramelized onions, melted cheese, black pepper aur jo bhi secret tadka tu daalti h.',
  },
  {
    step: 'Step 04',
    detail:
      'Ek bite le aur 2 second ruk, apne aap happy dance shuru ho jayega.',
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
    bike: false,
  });
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [isLightboxClosing, setIsLightboxClosing] = useState(false);
  const lightboxCloseTimerRef = useRef<number | null>(null);

  const loadedCollageItems = COLLAGE_ITEMS.filter((item) => item.slot.src.trim().length > 0);
  const activeLightboxIdx = lightboxId
    ? loadedCollageItems.findIndex((item) => item.id === lightboxId)
    : -1;
  const activeLightboxItem = activeLightboxIdx >= 0 ? loadedCollageItems[activeLightboxIdx] : null;

  const openLightbox = useCallback((id: string) => {
    if (lightboxCloseTimerRef.current !== null) {
      window.clearTimeout(lightboxCloseTimerRef.current);
      lightboxCloseTimerRef.current = null;
    }
    setIsLightboxClosing(false);
    setLightboxId(id);
  }, []);

  const closeLightbox = useCallback(() => {
    setIsLightboxClosing(true);
    if (lightboxCloseTimerRef.current !== null) {
      window.clearTimeout(lightboxCloseTimerRef.current);
    }
    lightboxCloseTimerRef.current = window.setTimeout(() => {
      setLightboxId(null);
      setIsLightboxClosing(false);
      lightboxCloseTimerRef.current = null;
    }, 240);
  }, []);

  const stepLightbox = useCallback(
    (dir: -1 | 1) => {
      if (loadedCollageItems.length < 2 || activeLightboxIdx < 0) return;
      const nextIdx = (activeLightboxIdx + dir + loadedCollageItems.length) % loadedCollageItems.length;
      setLightboxId(loadedCollageItems[nextIdx].id);
    },
    [activeLightboxIdx, loadedCollageItems],
  );

  useEffect(() => {
    if (!activeLightboxItem) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeLightbox();
      else if (event.key === 'ArrowLeft') stepLightbox(-1);
      else if (event.key === 'ArrowRight') stepLightbox(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeLightboxItem, closeLightbox, stepLightbox]);

  useEffect(() => {
    return () => {
      if (lightboxCloseTimerRef.current !== null) {
        window.clearTimeout(lightboxCloseTimerRef.current);
      }
    };
  }, []);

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
  const stopsRef = useRef<number[]>([0, 0.2, 0.4, 0.6, 0.8, 1]);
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
      const cs = window.getComputedStyle(viewport);
      const padX =
        (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      const innerWidth = Math.max(1, viewport.clientWidth - padX);
      const maxTravel = Math.max(0, Math.ceil(rail.scrollWidth - innerWidth + 16));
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
    window.addEventListener('resize', measure);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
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
      showToast('Asli scene on h.');
    }
  };

  const handleEnterAct3 = () => {
    showToast('Lights kam ho rahi h, Act III chalte h…');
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
              Peeche mud k dekho toh bada funny lagta h ki official hone se pehle
              kitne random scenes ho gaye the. Blindfold game, Pushkar ke chips,
              dost ki bike, aur tera wo onion sandwich.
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
              Is baat ka proof ki hum tabse saath khade the jab tu mujhe dhang se jaanti bhi nhi thi.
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
              portraitReel
              caption="Blindfolded game m galti se mere saamne aa gayi thi. Baad m pata chala ki wahi ladki tu thi jisko m dhundh rha tha 😭"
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
                  <Film size={13} />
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
                      &ldquo;Two people crossing paths during AIESEC onboarding, long before either
                      of us knew what came next.&rdquo;
                    </blockquote>
                    <p className="commentary-vogue-copy editorial-dropcap">
                      Shot right in the middle of onboarding week. Looking back at this clip now
                      feels a little surreal knowing how much followed it.
                    </p>
                  </div>
                ) : (
                  <div className="commentary-reality">
                    <span className="ed-meta-label">Asli Scene</span>
                    <p className="commentary-reality-note">
                      Blindfolded game m unexpectedly hum aamne saamne aa gye the. Uske baad m
                      sach m dhundh rha tha ki wo ladki thi kon, aur bht baad m jaake pata chala ki
                      wo tu hi thi 😂
                    </p>
                    <p className="commentary-reality-footnote">
                      Plot twist of the century honestly.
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
                Pushkar pool party mein talli hoke haath se chips khaaye, agle din sab bhool gaya
              </h3>
              <p className="pushkar-copy">
                Scene ye tha ki main poora talli tha aur aaram se tere haath se chips khaaye ja
                raha tha jaise roz ka kaam ho. Aur agle din mujhe kuch yaad hi nhi tha. Tu bhi
                bas khadi hoke mujhe apne snacks khatam krne de rhi thi.
              </p>
              <span className="pushkar-scribble">
                Is baat pe ek bada wala chips ka packet abhi bhi udhaar h tera.
              </span>
            </aside>
          </div>
        </div>
      </article>

      {/* Bike Training Video Reel — actual training day on friend's bike */}
      <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Friend's Bike Training Reel">
        <div className="ed-interlude__kicker font-meta">
          <span>BIKE TRAINING FOOTAGE</span>
          <span className="ed-interlude__note">Asli proof, zero excuses.</span>
        </div>
        <div className="ed-interlude--feature-wide">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.bikeTrainingVideo.key}
            kind="video"
            label={MEDIA_SLOTS.bikeTrainingVideo.label}
            src={MEDIA_SLOTS.bikeTrainingVideo.src}
            portraitReel
            caption="Meri wali p pair nhi pahunch rhe the toh dost ki bike laani padi 😭 asli training footage yaha h."
          />
          <div className="ed-interlude__copy">
            <span className="ed-meta-label">Riding Lesson 101</span>
            <h3 className="ed-interlude__title">Friend&apos;s Bike Training</h3>
            <p className="ed-interlude__body">
              Pehle wali photos toh front seat ki thi, ye h asli struggle. Clutch, brake, balance
              aur beech beech m poori hasi. Certified instructor bana diya tha tune mujhe.
            </p>
          </div>
        </div>
      </ScrollMotionSection>

      {/* Interlude — Dandiya & Chaar Diwaari Concert */}
      <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Dandiya and Chaar Diwaari Concert">
        <div className="ed-interlude__kicker font-meta">
          <span>NIGHTS OUT</span>
          <span className="ed-interlude__note">Ek Dandiya shaam, ek confusion wala concert.</span>
        </div>
        <div className="ed-interlude--mix">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveDandiyaPout.key}
            kind="image"
            label={MEDIA_SLOTS.archiveDandiyaPout.label}
            src={MEDIA_SLOTS.archiveDandiyaPout.src}
            aspectRatio="4 / 3"
            objectPosition="center 24%"
            caption="Is saal ka Dandiya, aur tera permanent pout."
          />
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveConcert.key}
            kind="image"
            label={MEDIA_SLOTS.archiveConcert.label}
            src={MEDIA_SLOTS.archiveConcert.src}
            aspectRatio="3 / 4"
            objectPosition="center 26%"
            caption="Chaar Diwaari ka concert. Hume ek gaana nhi aata tha, bss khade hoke vibe act kr rhe the... phir bhi cute din tha."
          />
        </div>
      </ScrollMotionSection>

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
                Scroll or use the side arrows to glide across five photographic plates and one movie
                stub from the &ldquo;just hanging out&rdquo; era.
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
                  const hasPhoto = item.slot.src.trim().length > 0;
                  return (
                    <article
                      key={item.id}
                      className="montage-plate act2-horiz-card"
                      style={{ '--card-i': cIdx } as CSSProperties}
                    >
                      {hasPhoto ? (
                        <button
                          type="button"
                          className="firsts-photo-trigger"
                          onClick={() => openLightbox(item.id)}
                          aria-label={`Open full photo: ${item.title}`}
                        >
                          <PlaceholderSlot
                            slotKey={item.slot.key}
                            kind={item.slot.kind}
                            label={item.slot.label}
                            src={item.slot.src}
                            aspectRatio={item.aspectRatio}
                            caption={item.caption}
                            objectPosition="center 20%"
                          />
                          <span className="firsts-photo-trigger__badge font-meta" aria-hidden="true">
                            <Maximize2 size={12} />
                            View full
                          </span>
                        </button>
                      ) : (
                        <PlaceholderSlot
                          slotKey={item.slot.key}
                          kind={item.slot.kind}
                          label={item.slot.label}
                          src={item.slot.src}
                          aspectRatio={item.aspectRatio}
                          caption={item.caption}
                          objectPosition="center 20%"
                        />
                      )}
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
                        <span>MOVIE DATE</span>
                      </div>
                      <h3 className="ticket-movie-title">The Amazing Spider-Man 2</h3>
                      <div className="ticket-details-grid">
                        <div>
                          <span className="ticket-detail-label">Venue</span>
                          <span className="ticket-detail-val">GT MALL</span>
                        </div>
                        <div>
                          <span className="ticket-detail-label">Screen</span>
                          <span className="ticket-detail-val">KIDS HALL</span>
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
                      &ldquo;GT k kids waale hall m TASM 2 dekhi thi humne. Bahar ek soft toy tha jo
                      lagbhag teri height ka tha, literally bohot cute din tha.&rdquo;
                    </p>
                    <span className="ed-meta-label">GT Kids Hall • TASM 2</span>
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
                {(['DANDIYA I', 'DANDIYA II', 'BIKE', 'HELMETS', 'TASM 2', 'TICKET'] as const).map((label, sIdx) => (
                  <button
                    key={label}
                    type="button"
                    className={`act2-horiz-stop-btn ${railUi.activeStop === sIdx ? 'is-active' : ''}`}
                    onClick={() => jumpToRailProgress(stopsRef.current[sIdx] ?? sIdx / 5)}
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
            Ekdam biased aur 100% honest review teri cooking ka, khaaskar wo onion sandwich.
          </p>
        </div>

        <div className="chef-spread">
          <div className="chef-photo-col">
            <PlaceholderSlot
              slotKey={MEDIA_SLOTS.cookingSandwichPhoto.key}
              kind={MEDIA_SLOTS.cookingSandwichPhoto.kind}
              label={MEDIA_SLOTS.cookingSandwichPhoto.label}
              src={MEDIA_SLOTS.cookingSandwichPhoto.src}
              aspectRatio="16 / 10"
              caption="5/5 caramelized onion sandwich. Michelin walon ko side rakh, asli chef yahin h."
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
              Bade restaurants side mein rakho. Jab tu stove pe khade hoke aaram se pyaz golden
              karti h na, aur unko crisp toast ke beech daal ke laati h, uska koi muqabla nhi.
              Seedha 5/5 har baar. Aur pehli bite ke baad happy dance alag se.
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

      {/* Interlude — Digicam Flash Feature */}
      <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Digicam Flash Selfie">
        <div className="ed-interlude--feature-wide">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveDigicam.key}
            kind="image"
            label={MEDIA_SLOTS.archiveDigicam.label}
            src={MEDIA_SLOTS.archiveDigicam.src}
            aspectRatio="4 / 3"
            objectPosition="center 25%"
            caption="Tere digicam ka flash."
          />
          <div className="ed-interlude__copy">
            <span className="ed-meta-label">Digicam Flash</span>
            <h3 className="ed-interlude__title">The It Couple Shot</h3>
            <p className="ed-interlude__body">
              Tere digicam se li thi, aur sach bolu toh hum dono isme thoda zyada hi hot lag rhe h
              (koi nazar na lagaye 😭).
            </p>
          </div>
        </div>
      </ScrollMotionSection>

      {/* ===================================================================
          SPREAD 4: SMRITI VAN & RAINY DAYS
         =================================================================== */}
      <ScrollMotionSection as="article" className="spread-section" ariaLabelledBy="spread-smriti-title">
        <div className="spread-watermark font-editorial" aria-hidden="true">
          RAIN
        </div>
        <div className="spread-section-header">
          <h2 id="spread-smriti-title" className="spread-section-title">
            Smriti Van
          </h2>
          <p className="spread-section-sub">
            Poori baarish m bheeg k ghume the, par shaayad bina baarish k itna maza aata bhi nhi.
            Uske baad swimming, aur maine galti se video Snap story p laga di. Tu 10-15 min tak
            hassi thi aur meri full izzat utar gayi thi 😭
          </p>
        </div>

        <div className="smriti-van-grid">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.smritiVanUmbrella.key}
            kind="image"
            label={MEDIA_SLOTS.smritiVanUmbrella.label}
            src={MEDIA_SLOTS.smritiVanUmbrella.src}
            aspectRatio="3 / 4"
            objectPosition="center 22%"
            caption="Poori bheeg gayi thi tu, phir bhi full smile."
          />
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.smritiVanPark.key}
            kind="image"
            label={MEDIA_SLOTS.smritiVanPark.label}
            src={MEDIA_SLOTS.smritiVanPark.src}
            aspectRatio="3 / 4"
            objectPosition="center 22%"
            caption="Bheegne k baad bhi mood ekdam top."
          />
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.smritiVanPeek.key}
            kind="image"
            label={MEDIA_SLOTS.smritiVanPeek.label}
            src={MEDIA_SLOTS.smritiVanPeek.src}
            aspectRatio="3 / 4"
            objectPosition="center 22%"
            caption="Moments before my Snap story disaster."
          />
        </div>
      </ScrollMotionSection>

      {/* ===================================================================
          ACT 2 -> ACT 3 CTA
         =================================================================== */}
      <footer ref={footerRef} className="act-transition-footer act-transition-footer--scroll">
        <h3 className="act-transition-heading">
          Time to Turn the Lights Low
        </h3>
        <p className="act-transition-sub">
          Saari masti ke baad ab wo shaant, pyari shaamein jo kabhi bhoolni nhi h.
        </p>
        <button type="button" className="act-cta-btn" onClick={handleEnterAct3}>
          Enter Act III
          <ArrowRight size={15} />
        </button>
      </footer>

      {/* Smooth Full-Photo Lightbox Portal (escapes rail transform context) */}
      {activeLightboxItem && typeof document !== 'undefined'
        ? createPortal(
            <div
              className={`firsts-lightbox ${isLightboxClosing ? 'is-closing' : ''}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="firsts-lightbox-title"
              onClick={(event) => {
                if (event.target === event.currentTarget) closeLightbox();
              }}
            >
              <button
                type="button"
                className="firsts-lightbox__close"
                onClick={closeLightbox}
                aria-label="Close full photo"
              >
                <X size={18} aria-hidden="true" />
              </button>

              {loadedCollageItems.length > 1 ? (
                <>
                  <button
                    type="button"
                    className="firsts-lightbox__nav firsts-lightbox__nav--prev"
                    onClick={() => stepLightbox(-1)}
                    aria-label="Previous photo"
                  >
                    <ChevronLeft size={22} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="firsts-lightbox__nav firsts-lightbox__nav--next"
                    onClick={() => stepLightbox(1)}
                    aria-label="Next photo"
                  >
                    <ChevronRight size={22} aria-hidden="true" />
                  </button>
                </>
              ) : null}

              <div className="firsts-lightbox__panel">
                <div className="firsts-lightbox__media">
                  <img
                    key={activeLightboxItem.id}
                    src={activeLightboxItem.slot.src}
                    alt={activeLightboxItem.slot.label}
                    className="firsts-lightbox__img"
                    decoding="async"
                  />
                </div>

                <div className="firsts-lightbox__copy">
                  <span className="firsts-lightbox__index font-meta">
                    Plate 0{activeLightboxIdx + 1} / 0{loadedCollageItems.length}
                  </span>
                  <h3 id="firsts-lightbox-title" className="firsts-lightbox__title font-editorial">
                    {activeLightboxItem.title}
                  </h3>
                  <p className="firsts-lightbox__caption font-literary">
                    {activeLightboxItem.caption}
                  </p>
                  <div className="firsts-lightbox__rule" />
                  <p className="firsts-lightbox__note font-literary">
                    <strong>{activeLightboxItem.memoryTitle}:</strong> {activeLightboxItem.memoryNote}
                  </p>
                  <p className="firsts-lightbox__hand font-handwritten">
                    {activeLightboxItem.handwrittenTag}
                  </p>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}
