import { useRef, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  MailOpen,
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
import AsciiEyesOverlay from '../AsciiEyesOverlay';
import HeartConstellation from '../HeartConstellation';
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
      'Oye Bhondu. Jo bhi dimaag mein ghoom rha h abhi, ek second ruk, shoulders neeche kar aur aaram se saans le.',
      'Har cheez ek hi raat mein solve krne ki zaroorat nhi hoti, aur akele sab sambhaalne ki bhi nhi. Bura din ho tab bhi yaad rakhna ki main hamesha saath hoon.',
    ],
    gentleReminder:
      'Aur haan, apne haath check kar abhi. Low ya stressed feel krte time nails ya side wali skin mat nochna ok? Haath neeche rakh, kuch garam pi le aur thoda chill kar.',
    hasVoiceNote: true,
    signoff: 'Hamesha yahin hoon tere saath.',
  },
  {
    id: 'miss-me',
    title: 'Open When You Miss Me',
    sealLabel: 'M',
    body: [
      'Agar main abhi saamne nhi hoon toh 5 second aankhein band krke play ke baad wali bike ride yaad kar. Thandi hawa, ek shared earphone aur poori shaanti.',
      '"OK Jaanu" ya "Night Changes" chala le, extra spicy momos order kar aur seedha text krde mujhe.',
    ],
    memoryCue: 'Ek shared earphone, garam chai aur koi doori nhi.',
    signoff: 'Jab bhi ye padhe message kr dena, bhale hi raat ke 2 baje hon.',
  },
  {
    id: 'need-reminder',
    title: 'Open When You Need a Reminder',
    sealLabel: '25',
    body: [
      'Agar kabhi bhool jaaye toh sun. Tu bilkul normal si shaamon ko bhi, chahe golgappe ho, bike practice ho, Jal Mahal wala pillar ya Tuesday ko banaya sandwich, meri favourite yaad bana deti h.',
      'Dogs ke liye ajeeb cute gaane banana ho ya haath phaila ke Chhota Momo banna, teri har side mujhe bht pasand h.',
    ],
    signoff: 'Kabhi doubt mat krna ki tu kitni important h mere liye, Bhondu.',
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
    openEnvelope,
    stats,
  } = useEditorial();

  const [showEyesReplay, setShowEyesReplay] = useState(false);
  const [expandedEnvelopes, setExpandedEnvelopes] = useState<Record<string, boolean>>({});

  const heroTrackRef = useRef<HTMLDivElement | null>(null);
  const jalMahalSectionRef = useRef<HTMLElement | null>(null);
  const jalMahalRef = useRef<HTMLDivElement | null>(null);
  const envelopesSectionRef = useRef<HTMLElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);

  useStickyScrollTrack(heroTrackRef, 60);
  useElementScrollProgress(jalMahalSectionRef, { start: 0.94, end: 0.2 });
  useElementScrollProgress(jalMahalRef, { start: 0.96, end: 0.1 });
  useElementScrollProgress(envelopesSectionRef, { start: 0.94, end: 0.25 });
  useElementScrollProgress(footerRef, { start: 0.96, end: 0.45 });
  usePointerParallax(jalMahalRef);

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
    showToast('Birthday Room chalte h…');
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
          <HeartConstellation />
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
              Itni masti, bike practice aur chaos ke baad kuch shaant shaamein bhi thi.
              Golden hour wali light, paani ke paas thandi hawa, jo kabhi bhoolni nhi h.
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
          caption="Kishan Bagh ki dhoop m teri aankhein dekhi thi, phir pagal hoke kam se kam 20 photos le li (zero regrets)."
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

      {/* Interlude — Golden Night Diptych */}
      <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Favorite Festive Evening Frames">
        <div className="ed-interlude__kicker font-meta">
          <span>DANDIYA ROLL</span>
          <span className="ed-interlude__note">Is saal ki meri favourite clicks.</span>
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
            caption="Is saal k Dandiya ki meri sabse favourite photo. Bas aise hi khush raha kr."
          />
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveFestiveClose.key}
            kind="image"
            label={MEDIA_SLOTS.archiveFestiveClose.label}
            src={MEDIA_SLOTS.archiveFestiveClose.src}
            aspectRatio="3 / 4"
            objectPosition="center 22%"
            dark
            caption="Same Dandiya, thodi bheed aur phir bhi meri nazar sirf tujhpe."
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
            Morning at Jal Mahal
          </h2>
          <p className="spread-section-sub">
            Subah Jal Mahal k pillar p baithe the, aur neeche meri bike p hum dono k helmets...
            pure couple goals honestly.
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
                aspectRatio="3 / 4"
                objectPosition="center 54%"
                dark={true}
                caption="Meri bike aur hum dono k helmets, pure couple goals."
              />
              <div className="jalmahal-water-sheen" aria-hidden="true" />
            </div>
            <div className="jalmahal-caption-row ed-meta-label">
              <span>JAL MAHAL • JAIPUR</span>
              <span>ON THAT PILLAR</span>
            </div>
          </div>

          <div className="jalmahal-prose-col">
            <h3 className="jalmahal-title">
              Jal Mahal Pillar &amp; Two Helmets
            </h3>
            <p className="jalmahal-body editorial-dropcap">
              Bht alag si shaanti thi uss subah. Hum dono aaram se Jal Mahal k pillar p baith k
              saari baatein kr rhe the, aur neeche bike p dono k helmets dekh k alag hi couple goals
              wali vibe aa rhi thi.
            </p>
            <p className="jalmahal-body">
              Koi drama nhi, koi jaldi nhi. Bss thandi hawa, shaant paani aur tu mere bagal m.
            </p>
            <p className="jalmahal-margin-line">
              &ldquo;Sach m meri abhi tak ki sabse calm morning thi.&rdquo;
            </p>
          </div>
        </div>

        {/* Companion vertical video from the same Jal Mahal morning */}
        <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Jal Mahal Pillar Video">
          <div className="ed-interlude__kicker font-meta">
            <span>SAME MORNING • JAL MAHAL</span>
            <span className="ed-interlude__note">Cute video alert 🤌😭</span>
          </div>
          <div className="ed-interlude--feature-wide">
            <PlaceholderSlot
              slotKey={MEDIA_SLOTS.jalMahalVideo.key}
              kind="video"
              label={MEDIA_SLOTS.jalMahalVideo.label}
              src={MEDIA_SLOTS.jalMahalVideo.src}
              portraitReel
              dark
              caption="Jal Mahal k pillar p baithe hue ye cute si video 🤌😭"
            />
            <div className="ed-interlude__copy">
              <span className="ed-meta-label" style={{ color: '#F3C6D3' }}>
                Jal Mahal • Pillar Tape
              </span>
              <h3 className="ed-interlude__title" style={{ color: '#FBF5EE' }}>
                My Favourite Quiet Clip
              </h3>
              <p className="ed-interlude__body" style={{ color: 'rgba(251, 245, 238, 0.8)' }}>
                Neeche dono k helmets pade the aur upar tu ye cute video banwa rhi thi. Koi filter
                nhi, bss exact wahi subah wali vibe.
              </p>
            </div>
          </div>
        </ScrollMotionSection>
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
            caption="Udaipur ghat."
          />
          <div className="udaipur-postcard__copy">
            <span className="ed-meta-label">Postcard</span>
            <h2 id="spread-udaipur-title" className="udaipur-postcard__title">
              Udaipur Ghat
            </h2>
            <p className="udaipur-postcard__body">
              Udaipur ghat wali ye photo mujhe hadd pasand h. Matlab bina try kiye itni pretty
              kaise lag leti h tu, thoda secret mereko bhi bata de.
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
            caption="Valentine's at The Farm. Angel straight from heaven lag rhi thi tu, m abhi tak confuse hu ki maine kaise pata liya itni sundar ladki ko 🤌😭"
          />
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveNightOut.key}
            kind="image"
            label={MEDIA_SLOTS.archiveNightOut.label}
            src={MEDIA_SLOTS.archiveNightOut.src}
            aspectRatio="3 / 4"
            objectPosition="center 22%"
            dark
            caption="New Year party jiska last second p confirm hua tha tera... suspense thriller se kam nhi thi tu uss din."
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
              3 notes yaha rakhe h, jab bhi mann kare khol k padh lena ({stats.envelopesOpened.length}/3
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
          Birthday Cake Time
        </h3>
        <p className="act-transition-sub">
          Birthday room mein aa ja, ek achhi si wish maang aur candles phoonk de.
        </p>
        <button type="button" className="act-cta-btn" onClick={handleEnterAct4}>
          Enter Act IV — The Birthday Room
          <ArrowRight size={15} />
        </button>
      </footer>
    </section>
  );
}
