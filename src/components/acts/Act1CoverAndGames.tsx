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
      'Pushkar pool party — what actually happened with that packet of chips?',
    options: [
      {
        id: 'a',
        label: 'We politely shared a bowl like normal, sober people.',
        isCorrect: false,
        reaction:
          'Haha, nobody near that pool was acting normal and you know it.',
      },
      {
        id: 'b',
        label:
          'I was drunk, ate chips straight out of your hand, and completely forgot later.',
        isCorrect: true,
        reaction:
          '10/10. Eating chips out of your hand and blanking on it the next day — peak Pushkar lore.',
      },
      {
        id: 'c',
        label: 'You dropped the whole packet into the pool.',
        isCorrect: false,
        reaction:
          'Close energy, wrong culprit — my drunk self was the one raiding your hand.',
      },
      {
        id: 'd',
        label: 'Neither of us even touched snacks.',
        isCorrect: false,
        reaction:
          'Please. Since when do snacks survive around us?',
      },
    ],
  },
  {
    id: 'bike-training',
    prompt:
      'Why did you have to learn riding on a friend’s bike instead of mine?',
    options: [
      {
        id: 'a',
        label: 'Because my bike had some fancy, super-hard clutch.',
        isCorrect: false,
        reaction:
          'Nice excuse, zero truth. Gravity had a much simpler problem.',
      },
      {
        id: 'b',
        label: 'Because your feet literally couldn’t reach the ground on mine.',
        isCorrect: true,
        reaction:
          'Certified Chhota Momo physics. Friend’s bike to the rescue so your shoes could actually touch the road.',
      },
      {
        id: 'c',
        label: 'Because you wanted a matching helmet color.',
        isCorrect: false,
        reaction:
          'Respect the aesthetic, but leg length was definitely the plot twist here.',
      },
      {
        id: 'd',
        label: 'Because you only ride bikes on Sundays.',
        isCorrect: false,
        reaction:
          'Nope — the ground was just a few inches too far down.',
      },
    ],
  },
  {
    id: 'first-date',
    prompt:
      'Forget fancy cafes — what was the very first thing you asked for on our first date?',
    options: [
      {
        id: 'a',
        label: 'A quiet 5-course sit-down dinner.',
        isCorrect: false,
        reaction:
          'Way too formal. We needed crunch, teekha pani, and zero chill.',
      },
      {
        id: 'b',
        label: 'Golgappe',
        isCorrect: true,
        reaction:
          'Golgappe on date one. Knew right then you were completely my kind of person.',
      },
      {
        id: 'c',
        label: 'A 6 AM morning walk.',
        isCorrect: false,
        reaction:
          'Bhondu + 6 AM cardio? Instant block.',
      },
      {
        id: 'd',
        label: 'Sitting in silence at a library.',
        isCorrect: false,
        reaction:
          'Cute fiction, but golgappe won easily.',
      },
    ],
  },
  {
    id: 'playlist-momo',
    prompt:
      'What happens 0.4 seconds after you take a bite of steamed momos with extra-spicy chutney?',
    options: [
      {
        id: 'a',
        label: 'You give a calm, serious food review.',
        isCorrect: false,
        reaction: 'Maybe after the shoulders stop grooving.',
      },
      {
        id: 'b',
        label: 'The involuntary happy dance kicks in immediately.',
        isCorrect: true,
        reaction:
          'Every single time. Good food = instant shoulder dance, zero exceptions.',
      },
      {
        id: 'c',
        label: 'You turn off Cheema Y and sit quietly.',
        isCorrect: false,
        reaction:
          'Fake news. Taylor, 1D, Ariana, Pritam, and Cheema Y only get louder.',
      },
      {
        id: 'd',
        label: 'You ask for mild tomato ketchup instead.',
        isCorrect: false,
        reaction: 'Never. Extra spicy chutney is non-negotiable.',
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
      'Done — steamed momos with dangerously extra-spicy chutney. Happy dance incoming.',
    icon: 'flame',
  },
  {
    id: 'chowmein',
    name: 'Chowmein',
    tag: 'Street-Style Comfort',
    confirmation: 'Chowmein locked in. Proper desi wok energy, zero regrets.',
    icon: 'utensils',
  },
  {
    id: 'pizza',
    name: 'Neapolitan Pizza',
    tag: 'Wood-Fired Mood',
    confirmation:
      'Neapolitan Pizza it is — proper thin crust, no compromises.',
    icon: 'sparkles',
  },
  {
    id: 'pasta',
    name: 'Mushroom Pasta',
    tag: 'Mushroom Bias',
    confirmation:
      'Mushroom Pasta ordered. Honestly, did we even need to pretend there was another option?',
    icon: 'leaf',
  },
  {
    id: 'brownie',
    name: 'Brownie',
    tag: 'Sweet Tooth Fix',
    confirmation:
      'Warm brownie sorted. Birthday calories don’t count on Dec 25 anyway.',
    icon: 'coffee',
  },
];

const DODGE_TAUNTS = [
  'Acha? Nice try. Pick something actual.',
  'No "tu bata de" allowed on your birthday.',
  'Still faster than our bike practice.',
  'Five solid options right above this, Bhondu.',
  'Extra spicy chutney mangwa dunga warna.',
  'Come on, just pick one already.',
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
    subtitle: 'Daily Fuel',
    note: 'Basically required before Bhondu even boots up properly for the day.',
  },
  {
    key: 'mushrooms',
    title: 'Mushrooms',
    subtitle: 'In Everything Possible',
    note: 'If mushrooms are on the menu, we both already know what you’re ordering.',
  },
  {
    key: 'sandwich',
    title: 'Caramelized Onion Sandwich',
    subtitle: '5/5 Chef Bhondu Special',
    note: 'Slow-cooked sweet onions, crisp toast, and instant happy-dance guarantee.',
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
      showToast('Happy Dance active — spontaneous shimmy mode on.');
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
      ? 'Indecisive? Go ahead, try clicking it.'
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
                    Chhota Momo &amp; the Extra-Spicy Chutney
                  </h2>
                  <p className="act1-cover-dek font-literary">
                    Sticking your arms out, making that goofy face, and calling
                    yourself a small momo — plus steamed momos with chutney
                    spicy enough to count as a personality trait.
                  </p>
                </div>

                <div className="act1-cover-line">
                  <h2 className="act1-cover-headline font-editorial">
                    The Post-Bite Happy Dance
                  </h2>
                  <p className="act1-cover-dek font-literary">
                    Feed you something genuinely tasty and give it half a second
                    — the shoulders start doing their own thing automatically.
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
                  Starring Bhondu (a.k.a. Chhota Momo &amp; Noel)
                </p>
              </div>

              <div className="act1-cover-col act1-cover-col--right">
                <div className="act1-cover-line">
                  <h2 className="act1-cover-headline font-editorial">
                    Childhood “Noel” &amp; the 1D Phase
                  </h2>
                  <p className="act1-cover-dek font-literary">
                    Still not over how you went by Noel because of Harry singing
                    “her name is Noel” on Teenage Dirtbag.
                  </p>
                </div>

                <div className="act1-cover-line">
                  <h2 className="act1-cover-headline font-editorial">
                    Taylor, 1D, Ariana, Pritam &amp; Cheema Y
                  </h2>
                  <p className="act1-cover-dek font-literary">
                    Plus the dumb little songs you make up for your dogs —
                    somehow it all lives in one chaotic, elite queue.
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
          <span>OFF-DUTY FRAMES • ARCHIVE CLIPPINGS</span>
          <span className="ed-interlude__note">Always the cutest person in the frame.</span>
        </div>
        <div className="ed-interlude--pair">
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archiveSunflowers.key}
            kind="image"
            label={MEDIA_SLOTS.archiveSunflowers.label}
            src={MEDIA_SLOTS.archiveSunflowers.src}
            aspectRatio="3 / 4"
            objectPosition="center 20%"
            caption="Sunflowers, glasses, and mid-call smiles."
          />
          <PlaceholderSlot
            slotKey={MEDIA_SLOTS.archivePuffer.key}
            kind="image"
            label={MEDIA_SLOTS.archivePuffer.label}
            src={MEDIA_SLOTS.archivePuffer.src}
            aspectRatio="3 / 4"
            objectPosition="center 20%"
            caption="Winter puffer, regular Tuesday energy."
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
              Four actual moments from our archive. Answer honestly — I still
              remember all of these better than you think.
            </p>

            <div className="act1-stat-box font-meta" aria-live="polite">
              <Award size={15} aria-hidden="true" />
              <span>
                Score: {computedScore} / {QUIZ_QUESTIONS.length}
              </span>
            </div>

            <p className="act1-margin-note font-handwritten">
              Note: yes, the Pushkar chips incident is still on record.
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
                        {selectedOpt.isCorrect ? 'Verified: ' : 'Plot Twist: '}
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
                      ? 'Certified Bhondu Lore Master.'
                      : `Final Verdict: ${computedScore}/${QUIZ_QUESTIONS.length} — Still unmistakably Bhondu.`}
                  </strong>
                  <span
                    className="font-literary"
                    style={{ fontSize: '0.94rem', color: 'var(--ink-muted, #5C444D)' }}
                  >
                    Score recorded in your Vol. 25.12 keepsake dossier.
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
            caption="Red scarf, night bike, zero effort."
          />
          <div className="ed-interlude__copy">
            <span className="ed-meta-label">Snapshot Break • Late Evening</span>
            <h3 className="ed-interlude__title">Main-Character Energy Next to a Parked Bike</h3>
            <p className="ed-interlude__body">
              Before we argue about what to order next — just pausing to appreciate how you turn
              literally any random roadside stop into a cover shot.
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
              Every single night’s hardest question. Pick something real below —
              or try clicking your usual answer.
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
              Your three absolute non-negotiables. Set all three to{' '}
              <strong>Peak Love</strong> and watch what happens.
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
            caption="Official visual proof — zero staging, pure food joy."
          />
          <div className="happy-dance-reel-wrap__meta">
            <span className="act1-dance-badge font-meta">
              <Film size={13} aria-hidden="true" />
              Archive Clip • Vertical 9:16
            </span>
            <h3 className="happy-dance-reel-wrap__title font-editorial">
              Caught on Tape: The Post-Bite Happy Dance
            </h3>
            <p className="happy-dance-reel-wrap__note font-literary">
              {allPeakLove
                ? 'Peak Love confirmed — press play on Exhibit B and watch the shoulders do their own thing.'
                : 'Evidence of what happens half a second after genuinely good food hits. Press play whenever you want a smile.'}
            </p>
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
                There It Is — Full Happy Dance Mode.
              </h3>
              <p
                className="font-literary"
                style={{ margin: 0, fontSize: '0.96rem', color: 'var(--ink-muted, #52303D)' }}
              >
                Coffee, mushrooms, and caramelized onion sandwich at 100%.
                Ready for the stories behind the photos?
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
