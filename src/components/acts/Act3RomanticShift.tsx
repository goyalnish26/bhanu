import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  Headphones,
  MailOpen,
  Pause,
  Play,
  Volume2,
} from 'lucide-react';
import { Drawer } from '@lucasmarkes/hairline/react';
import { MEDIA_SLOTS } from '../../config/mediaManifest';
import { useEditorial } from '../../context/EditorialContext';
import {
  useElementScrollProgress,
  usePointerParallax,
  useStickyScrollTrack,
} from '../../hooks/useScrollProgress';
import { formatAudioTime } from '../../utils/formatTime';
import AsciiEyesOverlay from '../AsciiEyesOverlay';
import HairlineEarphones from '../HairlineEarphones';
import PlaceholderSlot from '../PlaceholderSlot';
import ScrollMotionSection from '../ScrollMotionSection';
import '../../styles/acts23.css';

interface OpenWhenEnvelope {
  id: string;
  title: string;
  sealLabel: string;
  body: string[];
  gentleReminder?: string;
  memoryCue?: string;
  hasVoiceNote?: boolean;
  signoff: string;
}

const ENVELOPES: OpenWhenEnvelope[] = [
  {
    id: 'sad-overthinking',
    title: "Open When You're Sad or Overthinking",
    sealLabel: 'B',
    body: [
      'Hey Bhondu. Whatever is spinning in your head right now, pause for a second, drop your shoulders, and just breathe.',
      'You never have to figure everything out in one night, and you definitely don’t have to carry heavy stuff alone. Even on rough days, you are still safe, still deeply loved, and still my favorite person in every single room.',
    ],
    gentleReminder:
      'Also, quick check on your hands right now — please stop scratching your nails or peeling the skin beside your nails when you’re feeling low or stressed, okay? Put your hands down, grab a warm drink, and be gentle with yourself.',
    hasVoiceNote: true,
    signoff: 'Always right here with you.',
  },
  {
    id: 'miss-me',
    title: 'Open When You Miss Me',
    sealLabel: 'M',
    body: [
      'If I’m not right next to you right now, close your eyes for five seconds and picture that bike ride after the play — cold air, one shared earphone between us, and everything feeling completely still.',
      'Put on "OK Jaanu" or "Night Changes", order steamed momos with extra spicy chutney, and text me.',
    ],
    memoryCue: 'Shared earphones, warm chai, and zero real distance.',
    signoff: 'Text me whenever you read this — even if it’s 2 AM.',
  },
  {
    id: 'need-reminder',
    title: 'Open When You Need a Reminder',
    sealLabel: '25',
    body: [
      'In case you ever forget: you turn ordinary evenings — golgappe stalls, borrowed bike practice, sitting on a pillar by Jal Mahal, caramelized onions on a random Tuesday — into my favorite memories.',
      'From making dumb little songs for your dogs to sticking your arms out as Chhota Momo, every single version of you has my whole heart.',
    ],
    signoff: 'Never doubt how much you mean to me, Bhondu.',
  },
];

const HERO_WORDS = [
  'Then',
  'Everything',
  'Slowed',
  'Down,',
  'and',
  'It',
  'Got',
  'Real.',
];

export default function Act3RomanticShift() {
  const {
    setCurrentAct,
    showToast,
    activeTrackId,
    isPlaying,
    audioCurrentTime,
    audioDuration,
    setActiveTrack,
    togglePlay,
    seekTo,
    openEnvelope,
    stats,
  } = useEditorial();

  const [earphoneMemoryOpen, setEarphoneMemoryOpen] = useState(false);
  const [showEyesReplay, setShowEyesReplay] = useState(false);
  const [expandedEnvelopes, setExpandedEnvelopes] = useState<Record<string, boolean>>({});
  const [okJaanuMetaDuration, setOkJaanuMetaDuration] = useState<number>(0);
  const [isSeekingDeck, setIsSeekingDeck] = useState<boolean>(false);
  const [deckSeekValue, setDeckSeekValue] = useState<number>(0);

  const heroTrackRef = useRef<HTMLDivElement | null>(null);
  const earphonesSectionRef = useRef<HTMLElement | null>(null);
  const earphonesRef = useRef<HTMLDivElement | null>(null);
  const jalMahalSectionRef = useRef<HTMLElement | null>(null);
  const jalMahalRef = useRef<HTMLDivElement | null>(null);
  const envelopesSectionRef = useRef<HTMLElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);

  useStickyScrollTrack(heroTrackRef, 60);
  useElementScrollProgress(earphonesSectionRef, { start: 0.94, end: 0.22 });
  useElementScrollProgress(earphonesRef, { start: 0.94, end: 0.22 });
  useElementScrollProgress(jalMahalSectionRef, { start: 0.94, end: 0.2 });
  useElementScrollProgress(jalMahalRef, { start: 0.96, end: 0.1 });
  useElementScrollProgress(envelopesSectionRef, { start: 0.94, end: 0.25 });
  useElementScrollProgress(footerRef, { start: 0.96, end: 0.45 });
  usePointerParallax(earphonesRef);
  usePointerParallax(jalMahalRef);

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
      showToast('Cued "OK Jaanu" — Shared Earphones memory unfolded.');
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

  const handleToggleEnvelope = (id: string) => {
    setExpandedEnvelopes((prev) => {
      const nextOpen = !prev[id];
      if (nextOpen) {
        openEnvelope(id);
      }
      return { ...prev, [id]: nextOpen };
    });
  };

  const handleEnterAct4 = () => {
    showToast('Stepping into The Birthday Room...');
    setCurrentAct(4);
  };

  return (
    <section
      className="act3-shift act-container"
      aria-label="Act 3 — The Romantic Shift and Care Kit"
    >
      {/* Running Editorial Folio */}
      <div className="spread-folio">
        <span>ACT III — THE ROMANTIC SHIFT</span>
        <span>VOL. 25.12 • DEC 25, 2026</span>
      </div>

      {/* Awwwards Pinned Twilight Eclipse & Word-by-Word Illumination */}
      <div ref={heroTrackRef} className="act3-hero-track">
        <div className="act3-hero-sticky">
          <div className="act3-twilight-halo" aria-hidden="true" />
          <div className="act3-orbit act3-orbit--outer" aria-hidden="true" />
          <div className="act3-orbit act3-orbit--inner" aria-hidden="true" />
          <div className="act3-motes" aria-hidden="true">
            {Array.from({ length: 14 }).map((_, idx) => (
              <span key={idx} />
            ))}
          </div>

          <header className="spread-hero act3-hero-stage">
            <h1 className="spread-hero-title act3-word-title">
              {HERO_WORDS.map((word, idx) => (
                <span
                  key={word}
                  className="act3-word"
                  style={{ '--word-i': idx } as CSSProperties}
                >
                  {word}{' '}
                </span>
              ))}
            </h1>
            <p className="spread-hero-deck act3-hero-deck-reveal">
              After all the jokes, the bike practice, and the chaos, there were a few quiet
              evenings — one shared earphone wire, winter air over dark water — that I&apos;m never
              going to forget.
            </p>
          </header>
        </div>
      </div>

      {/* ===================================================================
          CINEMATIC 16:9 PLATE — GOLDEN HOUR EYES
         =================================================================== */}
      <ScrollMotionSection className="eyes-cinematic-band" ariaLabel="Golden Hour Eyes">
        <PlaceholderSlot
          slotKey={MEDIA_SLOTS.herEyesBanner.key}
          kind="image"
          label={MEDIA_SLOTS.herEyesBanner.label}
          src={MEDIA_SLOTS.herEyesBanner.src}
          aspectRatio="16 / 9"
          dark
          caption="Golden hour, quiet light — the exact reason this entire Act exists."
        />
        <div className="eyes-replay-bar">
          <button
            type="button"
            className="ed-btn ed-btn--ghost"
            onClick={() => setShowEyesReplay(true)}
            data-testid="replay-ascii-eyes-btn"
          >
            Replay ASCII Eyes Sequence
          </button>
        </div>
      </ScrollMotionSection>

      {showEyesReplay ? (
        <AsciiEyesOverlay
          ctaLabel="Back to Act III"
          onComplete={() => setShowEyesReplay(false)}
        />
      ) : null}

      {/* ===================================================================
          SPREAD 1: SHARED EARPHONES MOMENT ("OK JAANU")
         =================================================================== */}
      <article
        ref={earphonesSectionRef}
        className="spread-section spread-scroll-earphones"
        aria-labelledby="spread-earphones-title"
      >
        <div className="spread-watermark font-editorial" aria-hidden="true">
          III
        </div>
        <div className="spread-section-header">
          <h2 id="spread-earphones-title" className="spread-section-title">
            Shared Earphones &amp; &ldquo;OK Jaanu&rdquo;
          </h2>
          <p className="spread-section-sub">
            The bike ride back from that play — tap the earphones or play the song below.
          </p>
        </div>

        <div ref={earphonesRef} className="earphones-spread earphones-spread--scroll">
          {/* Interactive Hairline-style Isometric Wired Earphones */}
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

          {/* Right: Editorial Pull-Quote & Memory */}
          <div className="earphones-memory-col">
            {!earphoneMemoryOpen ? (
              <div className="earphones-memory-sealed">
                <Headphones size={24} style={{ color: 'var(--accent-rose)' }} />
                <p>
                  &ldquo;Coming back on the bike from that play, sharing one wire while &lsquo;OK
                  Jaanu&rsquo; played between us…&rdquo;
                </p>
                <button type="button" className="earphones-cue-btn" onClick={handleEarphoneCue}>
                  <Headphones size={14} />
                  Read This Memory
                </button>
              </div>
            ) : (
              <div className="earphones-memory-open">
                <blockquote className="earphones-quote">
                  &ldquo;That eye contact while &lsquo;OK Jaanu&rsquo; was playing between us —
                  proper love-at-first-sight feeling where neither of us even needed to say a
                  word.&rdquo;
                </blockquote>
                <p className="earphones-prose editorial-dropcap">
                  Heading back on the bike after the play with one earphone tucked in each ear and
                  the night breeze hitting our faces, everything around us suddenly went quiet. Then
                  we looked at each other — and I swear I knew right there.
                </p>
                <p className="earphones-prose">
                  Every time those opening notes of &ldquo;OK Jaanu&rdquo; come on, I&apos;m right
                  back on that ride with you.
                </p>
                <p className="earphones-handnote">
                  — Still my favorite song in the world, easily.
                </p>
              </div>
            )}
          </div>
        </div>
      </article>

      {/* Interlude — Golden Night Diptych */}
      <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Favorite Festive Evening Frames">
        <div className="ed-interlude__kicker font-meta">
          <span>EVENING ARCHIVE • FAVORITE ROLL</span>
          <span className="ed-interlude__note">Still my favorite photo of us, easily.</span>
        </div>
        <div className="ed-interlude--pair">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveFavUs.key}
            kind="image"
            label={MEDIA_SLOTS.archiveFavUs.label}
            src={MEDIA_SLOTS.archiveFavUs.src}
            aspectRatio="3 / 4"
            objectPosition="center 24%"
            dark
            caption="My actual favorite photo of us."
          />
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveFestiveClose.key}
            kind="image"
            label={MEDIA_SLOTS.archiveFestiveClose.label}
            src={MEDIA_SLOTS.archiveFestiveClose.src}
            aspectRatio="3 / 4"
            objectPosition="center 22%"
            dark
            caption="That quiet look up right in the middle of the crowd."
          />
        </div>
      </ScrollMotionSection>

      {/* ===================================================================
          SPREAD 2: WINTER AT JAL MAHAL
         =================================================================== */}
      <article
        ref={jalMahalSectionRef}
        className="spread-section spread-scroll-jalmahal"
        aria-labelledby="spread-jalmahal-title"
      >
        <div className="spread-watermark font-editorial" aria-hidden="true">
          DUSK
        </div>
        <div className="spread-section-header">
          <h2 id="spread-jalmahal-title" className="spread-section-title">
            Winter Evening at Jal Mahal
          </h2>
          <p className="spread-section-sub">
            Sitting up on a pillar as darkness set in — cold air, quiet water, zero rush.
          </p>
        </div>

        <div ref={jalMahalRef} className="jalmahal-spread jalmahal-spread--scroll">
          <div className="jalmahal-frame">
            <div className="jalmahal-plate-wrap">
              <PlaceholderSlot
                slotKey={MEDIA_SLOTS.jalMahalWinterPhoto.key}
                kind={MEDIA_SLOTS.jalMahalWinterPhoto.kind}
                label={MEDIA_SLOTS.jalMahalWinterPhoto.label}
                src={MEDIA_SLOTS.jalMahalWinterPhoto.src}
                aspectRatio="16 / 10"
                dark={true}
                caption="Jal Mahal • Winter Evening After Dark"
              />
              <div className="jalmahal-water-sheen" aria-hidden="true" />
            </div>
            <div className="jalmahal-caption-row ed-meta-label">
              <span>JAL MAHAL • JAIPUR</span>
              <span>ON THAT PILLAR AFTER DARK</span>
            </div>
          </div>

          <div className="jalmahal-prose-col">
            <h3 className="jalmahal-title">
              Sitting Up on That Pillar Near Jal Mahal as It Got Dark
            </h3>
            <p className="jalmahal-body editorial-dropcap">
              There was something ridiculously peaceful about sitting up on a pillar near Jal Mahal
              on that cold winter evening while darkness slowly settled over the water. Nobody
              rushing anywhere, just talking about everything and nothing.
            </p>
            <p className="jalmahal-body">
              No big dramatic speeches needed — just freezing hands, quiet lake lights, and feeling
              completely at home sitting next to you.
            </p>
            <p className="jalmahal-margin-line">
              &ldquo;Honestly one of the calmest evenings I&apos;ve ever had.&rdquo;
            </p>
          </div>
        </div>
      </article>

      {/* ===================================================================
          SPREAD 2B: UDAIPUR POSTCARD
         =================================================================== */}
      <ScrollMotionSection as="article" className="spread-section" ariaLabelledBy="spread-udaipur-title">
        <div className="spread-watermark font-editorial" aria-hidden="true">
          LAKE
        </div>
        <div className="udaipur-postcard">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.udaipurLakePhoto.key}
            kind="image"
            label={MEDIA_SLOTS.udaipurLakePhoto.label}
            src={MEDIA_SLOTS.udaipurLakePhoto.src}
            aspectRatio="3 / 4"
            objectPosition="center 22%"
            dark
            caption="Udaipur — calm water, soft hills, effortless frame."
          />
          <div className="udaipur-postcard__copy">
            <span className="ed-meta-label">Postcard from Udaipur</span>
            <h2 id="spread-udaipur-title" className="udaipur-postcard__title">
              Still Water, Hills &amp; You Looking Right at Home
            </h2>
            <p className="udaipur-postcard__body">
              Not Jal Mahal — that photo has its own frame waiting right above. This one is pure
              Udaipur calm: sandstone parapet, mist over the water, and the easiest magazine shot on
              the entire roll.
            </p>
          </div>
        </div>
      </ScrollMotionSection>

      {/* Interlude — Fairy Lights & Dressed-Up Night */}
      <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Evening Glam Frames">
        <div className="ed-interlude--pair">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveFairyLights.key}
            kind="image"
            label={MEDIA_SLOTS.archiveFairyLights.label}
            src={MEDIA_SLOTS.archiveFairyLights.src}
            aspectRatio="3 / 4"
            objectPosition="center 24%"
            dark
            caption="Petal walkway under warm fairy lights."
          />
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveNightOut.key}
            kind="image"
            label={MEDIA_SLOTS.archiveNightOut.label}
            src={MEDIA_SLOTS.archiveNightOut.src}
            aspectRatio="3 / 4"
            objectPosition="center 22%"
            dark
            caption="All dressed up — zero chill, full stare."
          />
        </div>
      </ScrollMotionSection>

      {/* ===================================================================
          SPREAD 3: "OPEN WHEN..." CORRESPONDENCE NOTES
         =================================================================== */}
      <article
        ref={envelopesSectionRef}
        className="spread-section spread-scroll-envelopes"
        aria-labelledby="spread-envelopes-title"
      >
        <div className="spread-watermark font-editorial" aria-hidden="true">
          25.12
        </div>
        <div className="spread-section-header editorial-split-head">
          <div>
            <h2 id="spread-envelopes-title" className="spread-section-title">
              Open When You Need Me
            </h2>
            <p className="spread-section-sub">
              Three notes kept here whenever you want to read them ({stats.envelopesOpened.length}/3
              opened).
            </p>
          </div>
          <Drawer
            play
            intensity={0.65}
            theme="dark"
            label="Interactive three-drawer correspondence cabinet"
            className="hairline-figure"
          />
        </div>

        <div className="correspondence-list">
          {ENVELOPES.map((env, eIdx) => {
            const isOpen = Boolean(expandedEnvelopes[env.id]);
            const wasOpenedBefore = stats.envelopesOpened.includes(env.id);

            return (
              <div
                key={env.id}
                className={`correspondence-item ${isOpen ? 'is-open' : ''}`}
                style={{ '--env-i': eIdx } as CSSProperties}
              >
                <button
                  type="button"
                  className="correspondence-trigger"
                  onClick={() => handleToggleEnvelope(env.id)}
                  aria-expanded={isOpen}
                >
                  <span className="correspondence-seal" aria-hidden="true">
                    {env.sealLabel}
                  </span>
                  <h3 className="correspondence-title">{env.title}</h3>
                  <span className="correspondence-action">
                    <MailOpen size={14} />
                    {isOpen
                      ? 'Fold away'
                      : wasOpenedBefore
                        ? 'Opened • Read again'
                        : 'Sealed • Unfold letter'}
                  </span>
                </button>

                {isOpen && (
                  <div className="correspondence-letter-sheet">
                    {env.body.map((para) => (
                      <p key={para} className="correspondence-letter-copy">
                        {para}
                      </p>
                    ))}

                    {env.gentleReminder && (
                      <div className="correspondence-gentle-note">
                        <strong>Gentle check-in:</strong> {env.gentleReminder}
                      </div>
                    )}

                    {env.memoryCue && (
                      <div className="correspondence-gentle-note">
                        <strong>Memory cue:</strong> {env.memoryCue}
                      </div>
                    )}

                    {env.hasVoiceNote && (
                      <div className="correspondence-voice-wrap">
                        <div className="ed-meta-label" style={{ marginBottom: '0.5rem' }}>
                          <Volume2
                            size={12}
                            style={{ verticalAlign: 'text-bottom', marginRight: 6 }}
                          />
                          Recorded Comfort Note
                        </div>
                        <PlaceholderSlot
                          slotKey={MEDIA_SLOTS.careVoiceNote.key}
                          kind={MEDIA_SLOTS.careVoiceNote.kind}
                          label={MEDIA_SLOTS.careVoiceNote.label}
                          src={MEDIA_SLOTS.careVoiceNote.src}
                          dark={true}
                          caption="Press play whenever your head feels heavy"
                        />
                      </div>
                    )}

                    <p className="correspondence-signoff">{env.signoff}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </article>

      {/* ===================================================================
          ACT 3 -> ACT 4 CTA
         =================================================================== */}
      <footer ref={footerRef} className="act-transition-footer act-transition-footer--scroll">
        <h3 className="act-transition-heading">
          Okay — Birthday Cake Time.
        </h3>
        <p className="act-transition-sub">
          Come into the Birthday Room, make a proper wish, and blow out your candles.
        </p>
        <button type="button" className="act-cta-btn" onClick={handleEnterAct4}>
          Enter Act IV — The Birthday Room
          <ArrowRight size={15} />
        </button>
      </footer>
    </section>
  );
}
