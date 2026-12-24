import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Award,
  Check,
  Coffee,
  Film,
  Flame,
  Heart,
  Leaf,
  RotateCcw,
  Utensils,
} from 'lucide-react';
import { Turntable } from '@lucasmarkes/hairline/react';
import { MEDIA_SLOTS } from '../../config/mediaManifest';
import { useEditorial } from '../../context/EditorialContext';
import {
  useElementScrollProgress,
  usePointerParallax,
  useStickyScrollTrack,
} from '../../hooks/useScrollProgress';
import PlaceholderSlot from '../PlaceholderSlot';
import ScrollMotionSection from '../ScrollMotionSection';
import '../../styles/acts01.css';

interface QuizOption {
  id: string;
  label: string;
  isCorrect: boolean;
  reaction: string;
}

interface QuizQuestion {
  id: string;
  prompt: string;
  options: QuizOption[];
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'pushkar-chips',
    prompt:
      'Pushkar pool party yaad h? Us chips ke packet ka kya hua tha?',
    options: [
      {
        id: 'a',
        label: 'Share karke aaram se bowl mein khaya tha.',
        isCorrect: false,
        reaction:
          'Itna seedha koi nahi tha us pool ke paas.',
      },
      {
        id: 'b',
        label:
          'M talli tha, tere haath se chips kha rha tha, aur agle din sab bhool gaya.',
        isCorrect: true,
        reaction:
          'Haan bhai bilkul yahi hua tha. Tere haath se chips kha ke agle din poora memory wipe.',
      },
      {
        id: 'c',
        label: 'Tu poora packet pool mein gira chuki thi.',
        isCorrect: false,
        reaction:
          'Nahi yrr, galti meri thi, tera snack main uda raha tha.',
      },
      {
        id: 'd',
        label: 'Kisi ne chips ko touch hi nahi kiya.',
        isCorrect: false,
        reaction:
          'Tere aur mere aas paas chips bache? Impossible.',
      },
    ],
  },
  {
    id: 'bike-training',
    prompt:
      'Meri bike ki jagah dost ki bike pe kyu seekhna pada tha?',
    options: [
      {
        id: 'a',
        label: 'Kyunki meri bike ka clutch bahut tight tha.',
        isCorrect: false,
        reaction:
          'Achha bahaana h, par asli dikkat kuch aur hi thi.',
      },
      {
        id: 'b',
        label: 'Kyunki meri bike pe tere pair zameen tak nhi pahunch rahe the.',
        isCorrect: true,
        reaction:
          'Chhota Momo problems. Isliye dost ki bike mangwaani padi taaki pair toh tike.',
      },
      {
        id: 'c',
        label: 'Matching helmet color ke chakkar mein.',
        isCorrect: false,
        reaction:
          'Pink helmet badhiya tha, par asli issue height ka hi tha.',
      },
      {
        id: 'd',
        label: 'Kyunki tu sirf Sunday ko bike chalati h.',
        isCorrect: false,
        reaction:
          'Nahi, zameen thodi si neeche thi bas.',
      },
    ],
  },
  {
    id: 'first-date',
    prompt:
      'Bade cafes chhod ke hamari first date pe tune sabse pehle kya maanga tha?',
    options: [
      {
        id: 'a',
        label: 'Koi fancy cafe aur 5-course dinner.',
        isCorrect: false,
        reaction:
          'Bilkul nhi. Teekha paani aur crunch chahiye tha.',
      },
      {
        id: 'b',
        label: 'Golgappe',
        isCorrect: true,
        reaction:
          'First date pe seedha golgappe. Usi din samajh aa gaya tha tu alag hi vibe h.',
      },
      {
        id: 'c',
        label: 'Subah 6 baje wali morning walk.',
        isCorrect: false,
        reaction:
          'Tujhe subah 6 baje uthaunga toh block kr degi.',
      },
      {
        id: 'd',
        label: 'Library mein chupchap baithna.',
        isCorrect: false,
        reaction:
          'Bata de bhai, golgappe kisi din haare h kya?',
      },
    ],
  },
  {
    id: 'playlist-momo',
    prompt:
      'Extra spicy chutney ke saath momos ki pehli bite ke baad 1 second mein kya hota h?',
    options: [
      {
        id: 'a',
        label: 'Tu shanti se ek serious food review deti h.',
        isCorrect: false,
        reaction:
          'Review baad mein, pehle kandhe hilne band hon.',
      },
      {
        id: 'b',
        label: 'Apne aap happy dance shuru ho jaata h.',
        isCorrect: true,
        reaction:
          'Har baar. Achha khana mila nahi ki shoulders apne aap shuru.',
      },
      {
        id: 'c',
        label: 'Tu Cheema Y band krke chup baith jaati h.',
        isCorrect: false,
        reaction:
          'Bilkul jhooth. Taylor, 1D, Ariana, Pritam, Cheema Y sab aur tez bajta h.',
      },
      {
        id: 'd',
        label: 'Tu chutney ki jagah meetha ketchup maangti h.',
        isCorrect: false,
        reaction:
          'Kabhi nhi. Extra spicy chutney compulsory h.',
      },
    ],
  },
];

interface FoodChoice {
  id: string;
  name: string;
  tag: string;
  confirmation: string;
  icon: 'flame' | 'utensils' | 'sparkles' | 'leaf' | 'coffee';
}

const FOOD_CHOICES: FoodChoice[] = [
  {
    id: 'momos',
    name: 'Steamed Momos + Extra Spicy Chutney',
    tag: 'Chhota Momo Classic',
    confirmation:
      'Done h. Steamed momos aur extra spicy chutney. Happy dance aane wala h.',
    icon: 'flame',
  },
  {
    id: 'chowmein',
    name: 'Chowmein',
    tag: 'Street Style',
    confirmation: 'Chowmein lock ho gaya. Badhiya choice h.',
    icon: 'utensils',
  },
  {
    id: 'pizza',
    name: 'Neapolitan Pizza',
    tag: 'Pizza Mood',
    confirmation:
      'Neapolitan Pizza done. Proper thin crust.',
    icon: 'sparkles',
  },
  {
    id: 'pasta',
    name: 'Mushroom Pasta',
    tag: 'Mushroom Bias',
    confirmation:
      'Mushroom Pasta ordered. Pata hi tha yahi hoga.',
    icon: 'leaf',
  },
  {
    id: 'brownie',
    name: 'Brownie',
    tag: 'Meetha Fix',
    confirmation:
      'Garam brownie sorted. Dec 25 ko calories count nhi hoti.',
    icon: 'coffee',
  },
];

const DODGE_TAUNTS = [
  'Achha? Nice try, kuch sahi wala select kar.',
  'Birthday pe bhi "tu bata de" nhi chalega.',
  'Bike practice se toh tez bhag rha h ye button.',
  'Upar 5 options diye h Bhondu, ek choose kar.',
  'Extra spicy chutney double kr dunga warna.',
  'Chal na ab jaldi pick kar.',
];

type FavoriteKey = 'coffee' | 'mushrooms' | 'sandwich';
type RatingLevel = 1 | 2 | 3;

interface FavoriteItem {
  key: FavoriteKey;
  title: string;
  subtitle: string;
  note: string;
}

const FAVORITE_ITEMS: FavoriteItem[] = [
  {
    key: 'coffee',
    title: 'Coffee',
    subtitle: 'Roz ka kaam',
    note: 'Subah bina coffee ke toh dimaag bhi chalu nhi hota tera.',
  },
  {
    key: 'mushrooms',
    title: 'Mushrooms',
    subtitle: 'Har cheez mein',
    note: 'Menu pe mushrooms dikhe toh sochne ki zaroorat hi nhi padti.',
  },
  {
    key: 'sandwich',
    title: 'Caramelized Onion Sandwich',
    subtitle: '5/5 Chef Bhondu',
    note: 'Slow-cooked onions, crisp toast, aur uske baad seedha happy dance.',
  },
];

const RATING_LABELS: { level: RatingLevel; label: string; isPeak?: boolean }[] = [
  { level: 1, label: 'Nice' },
  { level: 2, label: 'Craving' },
  { level: 3, label: 'Peak Love', isPeak: true },
];

function renderFoodIcon(kind: FoodChoice['icon']) {
  switch (kind) {
    case 'flame':
      return <Flame size={16} aria-hidden="true" />;
    case 'utensils':
      return <Utensils size={16} aria-hidden="true" />;
    case 'sparkles':
      return <Film size={16} aria-hidden="true" />;
    case 'leaf':
      return <Leaf size={16} aria-hidden="true" />;
    case 'coffee':
      return <Coffee size={16} aria-hidden="true" />;
  }
}

export default function Act1CoverAndGames() {
  const {
    stats,
    setCurrentAct,
    setQuizScore,
    setChosenFood,
    setHappyDanceUnlocked,
    showToast,
  } = useEditorial();

  const [answers, setAnswers] = useState<Record<string, string>>({});

  const coverTrackRef = useRef<HTMLDivElement | null>(null);
  const coverPortraitRef = useRef<HTMLDivElement | null>(null);
  const tickerRef = useRef<HTMLDivElement | null>(null);
  const quizSectionRef = useRef<HTMLElement | null>(null);
  const menuSectionRef = useRef<HTMLElement | null>(null);
  const danceSectionRef = useRef<HTMLElement | null>(null);

  useStickyScrollTrack(coverTrackRef, 60);
  usePointerParallax(coverPortraitRef);
  useElementScrollProgress(tickerRef, { start: 1.0, end: 0.0 });
  useElementScrollProgress(quizSectionRef, { start: 0.92, end: 0.35 });
  useElementScrollProgress(menuSectionRef, { start: 0.92, end: 0.35 });
  useElementScrollProgress(danceSectionRef, { start: 0.92, end: 0.35 });

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const dodgeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastDodgeTimeRef = useRef<number>(0);
  const [dodgeCount, setDodgeCount] = useState<number>(0);
  const [dodgePos, setDodgePos] = useState<{ x: number; y: number } | null>(null);

  const [ratings, setRatings] = useState<Record<FavoriteKey, RatingLevel>>(() =>
    stats.happyDanceUnlocked
      ? { coffee: 3, mushrooms: 3, sandwich: 3 }
      : { coffee: 1, mushrooms: 1, sandwich: 1 },
  );
  const confettiFiredRef = useRef<boolean>(stats.happyDanceUnlocked);

  const answeredCount = Object.keys(answers).length;
  const computedScore = useMemo(() => {
    return QUIZ_QUESTIONS.reduce((acc, q) => {
      const pickedId = answers[q.id];
      const chosen = q.options.find((opt) => opt.id === pickedId);
      return chosen?.isCorrect ? acc + 1 : acc;
    }, 0);
  }, [answers]);

  useEffect(() => {
    setQuizScore(computedScore);
  }, [computedScore, setQuizScore]);

  const handlePickQuizOption = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleResetQuiz = () => {
    setAnswers({});
  };

  const moveDodgeButton = useCallback(() => {
    const now = performance.now();
    if (now - lastDodgeTimeRef.current < 120) return;
    lastDodgeTimeRef.current = now;

    const arena = arenaRef.current;
    const btn = dodgeBtnRef.current;
    if (!arena || !btn) return;

    const arenaRect = arena.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const pad = 12;

    const maxX = Math.max(pad, arenaRect.width - btnRect.width - pad);
    const maxY = Math.max(pad, arenaRect.height - btnRect.height - pad);

    let nextX = pad + Math.random() * Math.max(1, maxX - pad);
    let nextY = pad + Math.random() * Math.max(1, maxY - pad);

    if (dodgePos) {
      for (let attempt = 0; attempt < 6; attempt++) {
        const candidateX = pad + Math.random() * Math.max(1, maxX - pad);
        const candidateY = pad + Math.random() * Math.max(1, maxY - pad);
        const dist = Math.hypot(candidateX - dodgePos.x, candidateY - dodgePos.y);
        if (dist > 72 || attempt === 5) {
          nextX = candidateX;
          nextY = candidateY;
          break;
        }
      }
    }

    setDodgePos({
      x: Math.round(Math.min(maxX, Math.max(pad, nextX))),
      y: Math.round(Math.min(maxY, Math.max(pad, nextY))),
    });
    setDodgeCount((c) => c + 1);
  }, [dodgePos]);

  useEffect(() => {
    if (!dodgePos) return;
    const handleResize = () => {
      const arena = arenaRef.current;
      const btn = dodgeBtnRef.current;
      if (!arena || !btn) return;
      const maxX = Math.max(12, arena.clientWidth - btn.offsetWidth - 12);
      const maxY = Math.max(12, arena.clientHeight - btn.offsetHeight - 12);
      setDodgePos((prev) =>
        prev
          ? {
              x: Math.min(maxX, Math.max(12, prev.x)),
              y: Math.min(maxY, Math.max(12, prev.y)),
            }
          : null,
      );
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [dodgePos]);

  const handleDodgePointerEnter = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      moveDodgeButton();
    }
  };

  const handleDodgeTouchStart = (e: ReactTouchEvent<HTMLButtonElement>) => {
    e.preventDefault();
    moveDodgeButton();
  };

  const handlePickFood = (food: FoodChoice) => {
    setChosenFood(food.name);
    showToast(`Dinner locked: ${food.name}`);
  };

  const selectedFoodObj = FOOD_CHOICES.find((f) => f.name === stats.chosenFood);

  const totalPoints = ratings.coffee + ratings.mushrooms + ratings.sandwich;
  const meterPercent = Math.round(((totalPoints - 3) / 6) * 100);
  const allPeakLove =
    ratings.coffee === 3 && ratings.mushrooms === 3 && ratings.sandwich === 3;

  useEffect(() => {
    if (allPeakLove && !stats.happyDanceUnlocked) {
      setHappyDanceUnlocked(true);
    }
    if (allPeakLove && !confettiFiredRef.current) {
      confettiFiredRef.current = true;
      showToast('Happy Dance on ho gaya.');
      try {
        confetti({
          particleCount: 65,
          spread: 64,
          origin: { y: 0.72 },
          colors: ['#9E2A4B', '#F6DCE4', '#E7DFF3', '#B83B5E'],
        });
      } catch {
        // Ignore confetti errors in environments without canvas support
      }
    }
  }, [allPeakLove, setHappyDanceUnlocked, showToast, stats.happyDanceUnlocked]);

  const handleSetRating = (key: FavoriteKey, level: RatingLevel) => {
    setRatings((prev) => ({ ...prev, [key]: level }));
  };

  const activeTaunt =
    dodgeCount === 0
      ? 'Confused h? Ye wala daba k dekh ek baar.'
      : DODGE_TAUNTS[(dodgeCount - 1) % DODGE_TAUNTS.length];

  return (
    <div className="act1-page">
      {/* ===================================================================
          1. PINNED AWWWARDS PRINT MAGAZINE COVER STAGE
         =================================================================== */}
      <div ref={coverTrackRef} className="act1-cover-track">
        <div className="act1-cover-sticky">
          <div className="act1-cover-watermark font-editorial" aria-hidden="true">
            25.12
          </div>
          <article
            className="act1-cover act1-cover--choreographed"
            aria-label="The Bhondu Edit Magazine Cover"
          >
            <div className="act1-cover-folio font-meta">
              <span>VOL. 25.12 • DEC 25, 2026</span>
              <span>SPECIAL BIRTHDAY ISSUE</span>
              <span>PRICELESS (OR 1 PLATE MOMOS)</span>
            </div>

            <h1 className="act1-masthead font-editorial">
              THE <em>BHONDU</em> EDIT
            </h1>

            <div className="act1-cover-grid">
              <div className="act1-cover-col act1-cover-col--left">
                <div className="act1-cover-line">
                  <h2 className="act1-cover-headline font-editorial">
                    Chhota Momo &amp; Extra Spicy Chutney
                  </h2>
                  <p className="act1-cover-dek font-literary">
                    Haath phaila ke, ajeeb sa face bana ke khud ko chhota momo
                    bolna. Aur steamed momos ke saath extra teekhi chutney.
                  </p>
                </div>

                <div className="act1-cover-line">
                  <h2 className="act1-cover-headline font-editorial">
                    The Post-Bite Happy Dance
                  </h2>
                  <p className="act1-cover-dek font-literary">
                    Kuch tasty khila do aur aadhe second mein dekhna, kandhe
                    apne aap chal padte h.
                  </p>
                </div>
              </div>

              <div ref={coverPortraitRef} className="act1-cover-portrait act1-cover-portrait--tilt">
                <div className="act1-portrait-sheen-wrap">
                  <PlaceholderSlot
                    slotKey="coverPortrait"
                    kind="image"
                    label={MEDIA_SLOTS.coverPortrait.label}
                    src={MEDIA_SLOTS.coverPortrait.src}
                    aspectRatio="3 / 4"
                    objectPosition="center 25%"
                  />
                  <div className="act1-portrait-sheen" aria-hidden="true" />
                </div>
                <p className="act1-cover-note font-handwritten">
                  Gaitor ki Chhatri pe dupatta muh m daba ke ye candid... cover model toh poori h
                  (thodi pagal bhi 😭)
                </p>
              </div>

              <div className="act1-cover-col act1-cover-col--right">
                <div className="act1-cover-line">
                  <h2 className="act1-cover-headline font-editorial">
                    Childhood &ldquo;Noel&rdquo; &amp; the 1D Phase
                  </h2>
                  <p className="act1-cover-dek font-literary">
                    Abhi tak yaad h ki Harry ke &ldquo;her name is Noel&rdquo; ki wajah se
                    tune apna naam Noel rakh liya tha.
                  </p>
                </div>

                <div className="act1-cover-line">
                  <h2 className="act1-cover-headline font-editorial">
                    Taylor, 1D, Ariana, Pritam &amp; Cheema Y
                  </h2>
                  <p className="act1-cover-dek font-literary">
                    Aur saath mein wo ajeeb cute gaane jo tu apne dogs ke liye
                    banati h. Ek hi playlist mein sab fit h.
                  </p>
                </div>
              </div>
            </div>

            <footer className="act1-cover-bottom font-meta act1-folio-meta">
              <span>
                INSIDE: The Bhondu Test • Midnight Order Dilemma • Happy Dance Calibration
              </span>
              <span className="act1-scroll-cue">SCROLL TO OPEN ISSUE ↓</span>
            </footer>
          </article>
        </div>
      </div>

      {/* Dual Counter-Scrolling Kinetic Editorial Bands */}
      <div ref={tickerRef} className="act1-kinetic-ticker" aria-hidden="true">
        <div className="act1-kinetic-track font-editorial">
          <span>CHHOTA MOMO</span>
          <span>&bull;</span>
          <span>EXTRA SPICY CHUTNEY</span>
          <span>&bull;</span>
          <span>NOEL ERA</span>
          <span>&bull;</span>
          <span>TAYLOR SWIFT &amp; 1D</span>
          <span>&bull;</span>
          <span>ARIANA &amp; PRITAM</span>
          <span>&bull;</span>
          <span>CHEEMA Y</span>
          <span>&bull;</span>
          <span>HAPPY DANCE PROTOCOL</span>
          <span>&bull;</span>
          <span>DEC 25, 2026</span>
        </div>
        <div className="act1-kinetic-track act1-kinetic-track--reverse font-meta">
          <span>THE BHONDU EDIT</span>
          <span>/</span>
          <span>VOL. 25.12</span>
          <span>/</span>
          <span>PUSHKAR POOL PARTY DISPATCH</span>
          <span>/</span>
          <span>FRIEND&apos;S BIKE TRAINING</span>
          <span>/</span>
          <span>GOLGAPPE FIRST DATE</span>
          <span>/</span>
          <span>CARAMELIZED ONION SANDWICH</span>
          <span>/</span>
          <span>PRINTED FOR BHONDU</span>
        </div>
      </div>

      {/* Interlude — Off-Duty Frames */}
      <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Off-Duty Frames">
        <div className="ed-interlude__kicker font-meta">
          <span>GOVIND DEVJI &amp; MANSAROVAR</span>
          <span className="ed-interlude__note">Do random din, dono kaafi cute.</span>
        </div>
        <div className="ed-interlude--pair">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveSunflowers.key}
            kind="image"
            label={MEDIA_SLOTS.archiveSunflowers.label}
            src={MEDIA_SLOTS.archiveSunflowers.src}
            aspectRatio="3 / 4"
            objectPosition="center 20%"
            caption="New Year subah Govind Devji. Do sunflowers kyuki akela nhi dete (waise akela tujhe bhi nhi chhodunga)."
          />
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archivePuffer.key}
            kind="image"
            label={MEDIA_SLOTS.archivePuffer.label}
            src={MEDIA_SLOTS.archivePuffer.src}
            aspectRatio="3 / 4"
            objectPosition="center 20%"
            caption="Random shaam Mansarovar, aur tu Been There k bahar mera 10 min wait kr rhi thi. Itna patience zindagi m pehli baar dekha tera."
          />
        </div>
      </ScrollMotionSection>

      {/* ===================================================================
          2. "BHONDU TEST" QUIZ
         =================================================================== */}
      <section
        ref={quizSectionRef}
        className="act1-scroll-reveal"
        aria-labelledby="bhondu-test-heading"
      >
        <div className="act1-section-watermark font-editorial" aria-hidden="true">
          01
        </div>
        <div className="act1-section-rule font-meta act1-folio-meta">
          <span>CULTURAL ARCHIVE • FACT CHECK</span>
          <span>VOL. 25.12 • DEC 25, 2026</span>
        </div>

        <div className="act1-spread-cols">
          <aside className="act1-sidebar-sticky">
            <h2 id="bhondu-test-heading" className="act1-heading font-editorial">
              The “Bhondu Test”
            </h2>
            <p className="act1-lead font-literary act1-dropcap">
              4 asli kisse. Sahi jawab dena, mujhe abhi tak ye sab yaad h.
            </p>

            <div className="act1-stat-box font-meta" aria-live="polite">
              <Award size={15} aria-hidden="true" />
              <span>
                Score: {computedScore} / {QUIZ_QUESTIONS.length}
              </span>
            </div>

            <p className="act1-margin-note font-handwritten">
              Haan, Pushkar chips wala scene abhi bhi record pe h.
            </p>
          </aside>

          <div className="act1-quiz-list">
            {QUIZ_QUESTIONS.map((q, qIdx) => {
              const selectedId = answers[q.id];
              const selectedOpt = q.options.find((opt) => opt.id === selectedId);

              return (
                <article
                  key={q.id}
                  className="act1-quiz-item"
                  style={{ '--item-i': qIdx } as CSSProperties}
                >
                  <h3 className="act1-quiz-prompt font-editorial">
                    {q.prompt}
                  </h3>

                  <div className="act1-quiz-options">
                    {q.options.map((opt) => {
                      const isSelected = selectedId === opt.id;
                      const showCorrectHighlight = isSelected && opt.isCorrect;

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={[
                            'act1-choice-btn font-literary',
                            isSelected ? 'is-selected' : '',
                            showCorrectHighlight ? 'is-correct' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          onClick={() => handlePickQuizOption(q.id, opt.id)}
                          aria-pressed={isSelected}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOpt ? (
                    <div className="act1-reaction-slip font-literary" role="status">
                      <strong>
                        {selectedOpt.isCorrect ? 'Sahi h: ' : 'Nahi yrr: '}
                      </strong>
                      {selectedOpt.reaction}
                    </div>
                  ) : null}
                </article>
              );
            })}

            {answeredCount === QUIZ_QUESTIONS.length ? (
              <div className="act1-quiz-verdict" role="status">
                <div>
                  <strong
                    className="font-editorial"
                    style={{ fontSize: '1.38rem', display: 'block' }}
                  >
                    {computedScore === QUIZ_QUESTIONS.length
                      ? 'Sahi khel gayi Bhondu, full marks.'
                      : `${computedScore}/${QUIZ_QUESTIONS.length} aaye, par koi na phir bhi tu hi Bhondu h.`}
                  </strong>
                  <span
                    className="font-literary"
                    style={{ fontSize: '0.94rem', color: 'var(--ink-muted, #5C444D)' }}
                  >
                    Score last wale receipt mein save ho gaya h.
                  </span>
                </div>

                <button
                  type="button"
                  className="act1-outline-btn font-meta"
                  onClick={handleResetQuiz}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  Retake
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Interlude — Night Bike Solo */}
      <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Red Scarf Night Bike Frame">
        <div className="ed-interlude--feature">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveBikeScarf.key}
            kind="image"
            label={MEDIA_SLOTS.archiveBikeScarf.label}
            src={MEDIA_SLOTS.archiveBikeScarf.src}
            aspectRatio="3 / 4"
            objectPosition="center 24%"
            caption="My Mikasa, on my bike."
          />
          <div className="ed-interlude__copy">
            <span className="ed-meta-label">Mussoorie • AOT</span>
            <h3 className="ed-interlude__title">The Mikasa Scarf</h3>
            <p className="ed-interlude__body">
              jabse AOT dekha tha socha tha I&apos;ll give this scarf to my mikasa , and I found
              her finally(bss mera sir mat kaat dena😭)
            </p>
          </div>
        </div>
      </ScrollMotionSection>

      {/* ===================================================================
          3. "ORDER KYA KAREIN?" DODGING BUTTON GAME
         =================================================================== */}
      <section
        ref={menuSectionRef}
        className="act1-scroll-reveal"
        aria-labelledby="order-heading"
      >
        <div className="act1-section-watermark font-editorial" aria-hidden="true">
          02
        </div>
        <div className="act1-section-rule font-meta act1-folio-meta">
          <span>MIDNIGHT DISPATCH • TABLE FOR TWO</span>
          <span>VOL. 25.12 • DEC 25, 2026</span>
        </div>

        <div className="act1-menu-header">
          <div>
            <h2 id="order-heading" className="act1-heading font-editorial">
              “Order Kya Karein?”
            </h2>
            <p className="act1-lead font-literary" style={{ marginBottom: 0 }}>
              Roz raat ka sabse mushkil sawal. Niche se kuch sahi pick kar, ya
              apna usual jawab click krke dekh.
            </p>
          </div>

          <span className="act1-stat-box font-meta">
            <Utensils size={14} aria-hidden="true" />
            <span>
              {stats.chosenFood ? `Picked: ${stats.chosenFood}` : 'Decision Pending'}
            </span>
          </span>
        </div>

        <div className="act1-menu-table" role="group" aria-label="Food Choices">
          {FOOD_CHOICES.map((food, fIdx) => {
            const isPicked = stats.chosenFood === food.name;
            return (
              <button
                key={food.id}
                type="button"
                className={`act1-menu-row ${isPicked ? 'is-picked' : ''}`}
                style={{ '--row-i': fIdx } as CSSProperties}
                onClick={() => handlePickFood(food)}
                aria-pressed={isPicked}
              >
                <span className="act1-menu-icon">
                  {renderFoodIcon(food.icon)}
                </span>
                <span className="act1-menu-name font-editorial">
                  {food.name}
                </span>
                <span className="act1-menu-note font-meta">
                  {isPicked ? 'Selected' : food.tag}
                </span>
              </button>
            );
          })}
        </div>

        <div
          ref={arenaRef}
          className="act1-dodge-arena"
          aria-label="Playful dodging button arena"
        >
          <p className="act1-dodge-taunt font-handwritten" aria-live="polite">
            {activeTaunt}
          </p>

          <button
            ref={dodgeBtnRef}
            type="button"
            className={`act1-dodge-btn font-meta ${dodgePos ? 'is-floating' : ''}`}
            style={
              dodgePos
                ? { transform: `translate3d(${dodgePos.x}px, ${dodgePos.y}px, 0)` }
                : undefined
            }
            onPointerEnter={handleDodgePointerEnter}
            onMouseEnter={moveDodgeButton}
            onTouchStart={handleDodgeTouchStart}
            onClick={(e) => {
              e.preventDefault();
              moveDodgeButton();
            }}
          >
            Pata nahi, tu bata de
          </button>
        </div>

        {selectedFoodObj ? (
          <div className="act1-order-slip font-literary" role="status">
            <div>
              <strong style={{ display: 'block', marginBottom: '0.2rem' }}>
                Order Confirmed: {selectedFoodObj.name}
              </strong>
              <span style={{ color: 'var(--ink-muted, #5C444D)' }}>
                {selectedFoodObj.confirmation}
              </span>
            </div>
            <Check size={18} color="#9E2A4B" aria-hidden="true" />
          </div>
        ) : null}
      </section>

      {/* ===================================================================
          4. "HAPPY DANCE METER"
         =================================================================== */}
      <section
        ref={danceSectionRef}
        className="act1-scroll-reveal"
        aria-labelledby="happy-dance-heading"
      >
        <div className="act1-section-watermark font-editorial" aria-hidden="true">
          03
        </div>
        <div className="act1-section-rule font-meta act1-folio-meta">
          <span>JOY CALIBRATION • THE SHIMMY INDEX</span>
          <span>VOL. 25.12 • DEC 25, 2026</span>
        </div>

        <div className="editorial-split-head" style={{ marginBottom: '1.25rem' }}>
          <div>
            <h2 id="happy-dance-heading" className="act1-heading font-editorial">
              The Happy Dance Meter
            </h2>
            <p className="act1-lead font-literary" style={{ marginBottom: 0 }}>
              Tere 3 favourite cheezein. Teeno ko{' '}
              <strong>Peak Love</strong> pe set kar aur dekh kya hota h.
            </p>
          </div>
          <Turntable
            play
            intensity={0.65}
            theme="light"
            label="Interactive flick-to-spin turntable"
            className="hairline-figure"
          />
        </div>

        <div className="act1-meter-wrap">
          <div className="act1-meter-labels font-meta">
            <span>Current Joy Output</span>
            <strong>{meterPercent}%</strong>
          </div>
          <div
            className="act1-meter-track"
            role="progressbar"
            aria-valuenow={meterPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Happy Dance Meter"
          >
            <div
              className="act1-meter-fill"
              style={{ width: `${meterPercent}%` }}
            />
          </div>
        </div>

        <div className="act1-fav-columns">
          {FAVORITE_ITEMS.map((item) => {
            const currentRating = ratings[item.key];
            const isPeak = currentRating === 3;

            return (
              <article
                key={item.key}
                className={`act1-fav-col ${isPeak ? 'is-peak' : ''}`}
              >
                <div>
                  <div className="act1-fav-title-row">
                    {item.key === 'coffee' ? (
                      <Coffee size={17} aria-hidden="true" />
                    ) : item.key === 'mushrooms' ? (
                      <Flame size={17} aria-hidden="true" />
                    ) : (
                      <Heart size={17} aria-hidden="true" />
                    )}
                    <h3 className="act1-fav-title font-editorial">
                      {item.title}
                    </h3>
                  </div>
                  <p className="act1-fav-subtitle font-meta">{item.subtitle}</p>
                  <p className="act1-fav-note font-literary">{item.note}</p>
                </div>

                <div
                  className="act1-rating-row"
                  role="group"
                  aria-label={`Rate ${item.title}`}
                >
                  {RATING_LABELS.map((opt) => (
                    <button
                      key={opt.level}
                      type="button"
                      className={`act1-rating-btn font-meta ${
                        currentRating === opt.level ? 'is-active' : ''
                      }`}
                      onClick={() => handleSetRating(item.key, opt.level)}
                      aria-pressed={currentRating === opt.level}
                    >
                      {opt.isPeak ? (
                        <Heart size={12} aria-hidden="true" />
                      ) : null}
                      {opt.label}
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </div>

        <ScrollMotionSection className="happy-dance-reel-wrap" ariaLabel="Post-Bite Happy Dance Reel">
          <PlaceholderSlot
            slotKey="happyDanceVideo"
            kind="video"
            label={MEDIA_SLOTS.happyDanceVideo.label}
            src={MEDIA_SLOTS.happyDanceVideo.src}
            portraitReel
            posterAt={7}
            dark
          />
          <div className="happy-dance-reel-wrap__meta">
            <span className="act1-dance-badge font-meta">
              <Film size={13} aria-hidden="true" />
              Video • Happy Dance
            </span>
            <h3 className="happy-dance-reel-wrap__title font-editorial">
              The Post-Bite Happy Dance
            </h3>
            <p className="happy-dance-reel-wrap__note font-literary">
              I just love it when you do this little dance whenever you eat something yummmm 😭🤌
            </p>
            <p className="ed-meta-label" style={{ margin: '0.25rem 0 0', opacity: 0.78 }}>
              Midori Cafe, post mushroom ramen &amp; open toast
            </p>
          </div>
        </ScrollMotionSection>

        {/* Midori Cafe companion right beside Happy Dance (same day!) */}
        <ScrollMotionSection as="aside" className="ed-interlude" ariaLabel="Midori Cafe">
          <div className="ed-interlude--feature">
            <PlaceholderSlot
              slotKey={MEDIA_SLOTS.archiveMirrorGreen.key}
              kind="image"
              label={MEDIA_SLOTS.archiveMirrorGreen.label}
              src={MEDIA_SLOTS.archiveMirrorGreen.src}
              aspectRatio="3 / 4"
              objectPosition="center 26%"
              caption="Michael movie k baad Midori."
            />
            <div className="ed-interlude__copy">
              <span className="ed-meta-label">
                Midori Cafe
              </span>
              <h3 className="ed-interlude__title">
                Ramen, Toast &amp; Happy Dance
              </h3>
              <p className="ed-interlude__body">
                Michael dekhne k baad seedha Midori gye the. Mushroom ramen aur open toast dono
                ekdam killer the (wahi kha k kiya tha tune wo happy dance).
              </p>
            </div>
          </div>
        </ScrollMotionSection>

        {allPeakLove ? (
          <div className="act1-dance-banner" role="status">
            <div>
              <span className="act1-dance-badge font-meta">
                <Heart size={13} aria-hidden="true" />
                Happy Dance Active
              </span>
              <h3
                className="font-editorial"
                style={{ margin: '0 0 0.25rem', fontSize: '1.72rem' }}
              >
                Le bhai, full happy dance mode on.
              </h3>
              <p
                className="font-literary"
                style={{ margin: 0, fontSize: '0.96rem', color: 'var(--ink-muted, #52303D)' }}
              >
                Coffee, mushrooms aur sandwich teeno 100%. Chal ab photos ke
                peeche wali kahaniyan dekhte h.
              </p>
            </div>

            <button
              type="button"
              className="act1-cta-next font-meta"
              onClick={() => setCurrentAct(2)}
            >
              Continue to Act II: Behind the Lens
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="act1-bottom-nav">
            <button
              type="button"
              className="act1-cta-next font-meta"
              onClick={() => setCurrentAct(2)}
            >
              Turn to Act II: Behind the Lens
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
