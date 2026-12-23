import { useEffect, useRef, useState } from 'react';
import ActNavigation, { EditorialFooter } from './components/ActNavigation';
import AsciiEyesOverlay from './components/AsciiEyesOverlay';
import BouquetIntro from './components/BouquetIntro';
import ChhotaMomoVault from './components/ChhotaMomoVault';
import CustomCursor from './components/CustomCursor';
import VinylPlayer from './components/VinylPlayer';
import Act0Clearance from './components/acts/Act0Clearance';
import Act1CoverAndGames from './components/acts/Act1CoverAndGames';
import Act2EditorialSpreads from './components/acts/Act2EditorialSpreads';
import Act3RomanticShift from './components/acts/Act3RomanticShift';
import Act4BirthdayRoom from './components/acts/Act4BirthdayRoom';
import Act5CinemaFinale from './components/acts/Act5CinemaFinale';
import { useEditorial } from './context/EditorialContext';
import { useActScrollRibbon } from './hooks/useScrollProgress';
import { useKeepsakeReveals } from './hooks/useKeepsakeReveals';
import type { ActId, TrackId } from './types/editorial';
import { releasePetals } from './utils/petals';
import './styles/keepsake.css';

type CurtainPhase = 'idle' | 'closing' | 'hold' | 'opening';

const ACT_AUTOPLAY_TRACKS: Partial<Record<ActId, TrackId>> = {
  2: 'last-first-kiss',
  3: 'steal-my-girl',
  4: 'night-changes',
  5: 'ok-jaanu',
};

const CURTAIN_LABELS: Record<ActId, { folio: string; title: string }> = {
  0: { folio: 'CLEARANCE', title: 'Subject Check: Bhondu' },
  1: { folio: 'ACT I', title: 'The Cover Story' },
  2: { folio: 'ACT II', title: 'Behind the Lens' },
  3: { folio: 'ACT III', title: 'The Twilight Shift' },
  4: { folio: 'ACT IV', title: 'The Birthday Room' },
  5: { folio: 'ACT V', title: 'Feb 11 & Keepsakes' },
};

export default function App() {
  const { currentAct, isUnsealed, toastMessage, setActiveTrack } = useEditorial();
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });
  const [introExiting, setIntroExiting] = useState<boolean>(false);
  const [displayedAct, setDisplayedAct] = useState<ActId>(currentAct);
  const [curtainPhase, setCurtainPhase] = useState<CurtainPhase>('idle');
  const [curtainTarget, setCurtainTarget] = useState<ActId>(currentAct);
  const [showEyesPrelude, setShowEyesPrelude] = useState<boolean>(false);

  const prevActRef = useRef<ActId>(currentAct);
  const lastAutoPlayedActRef = useRef<ActId | null>(null);
  const timersRef = useRef<number[]>([]);

  const displayedTheme = displayedAct >= 3 ? 'twilight' : 'editorial';
  const showEditorialChrome = isUnsealed && displayedAct >= 1;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', displayedTheme);
  }, [displayedTheme]);

  // Auto-play the curated soundtrack whenever entering Acts II, III, IV, or V
  useEffect(() => {
    if (!isUnsealed) return;
    if (lastAutoPlayedActRef.current === displayedAct) return;
    lastAutoPlayedActRef.current = displayedAct;

    const targetTrack = ACT_AUTOPLAY_TRACKS[displayedAct];
    if (targetTrack) {
      setActiveTrack(targetTrack, true);
    }
  }, [displayedAct, isUnsealed, setActiveTrack]);

  useEffect(() => {
    if (prevActRef.current === currentAct) return;
    const fromAct = prevActRef.current;
    prevActRef.current = currentAct;

    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Initial Act 0 -> Act 1 unsealing already has the wax-seal light flood
    if ((fromAct === 0 && currentAct === 1) || reducedMotion) {
      setShowEyesPrelude(false);
      setDisplayedAct(currentAct);
      setCurtainPhase('idle');
      return;
    }

    // Play the cinematic ASCII Eyes prelude before entering the Twilight shift (Act II -> Act III)
    if (fromAct === 2 && currentAct === 3) {
      setCurtainPhase('idle');
      setShowEyesPrelude(true);
      return;
    }

    setShowEyesPrelude(false);
    setCurtainTarget(currentAct);
    setCurtainPhase('closing');

    const tSwap = window.setTimeout(() => {
      setDisplayedAct(currentAct);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      setCurtainPhase('hold');
    }, 760);

    const tOpen = window.setTimeout(() => {
      setCurtainPhase('opening');
      releasePetals('seam');
    }, 1260);

    const tDone = window.setTimeout(() => {
      setCurtainPhase('idle');
    }, 2440);

    timersRef.current = [tSwap, tOpen, tDone];
  }, [currentAct]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useKeepsakeReveals();
  useActScrollRibbon(`${displayedAct}-${isUnsealed}`);

  const renderAct = () => {
    switch (displayedAct) {
      case 0:
        return <Act0Clearance />;
      case 1:
        return <Act1CoverAndGames />;
      case 2:
        return <Act2EditorialSpreads />;
      case 3:
        return <Act3RomanticShift />;
      case 4:
        return <Act4BirthdayRoom />;
      case 5:
        return <Act5CinemaFinale />;
      default:
        return <Act0Clearance />;
    }
  };

  return (
    <div
      className="editorial-root"
      data-theme={displayedTheme}
      data-act={displayedAct}
    >
      <div className="editorial-grain" aria-hidden="true" />

      {showEditorialChrome ? <ActNavigation /> : null}

      <main
        className={`editorial-stage ${
          showEditorialChrome ? 'editorial-stage--with-nav' : ''
        }`}
      >
        {showEditorialChrome ? (
          <>
            <div className="editorial-bg-watermark font-editorial" aria-hidden="true">
              25.12
            </div>
            <aside className="editorial-margin-rail font-meta" aria-hidden="true">
              <span className="editorial-margin-rail__label">THE BHONDU EDIT</span>
              <span className="editorial-margin-rail__track">
                <span className="editorial-margin-rail__fill" />
                <span className="editorial-margin-rail__pip" />
              </span>
              <span className="editorial-margin-rail__issue">VOL. 25.12</span>
            </aside>
          </>
        ) : null}
        <div key={displayedAct} className="editorial-act-enter">
          {!showIntro || introExiting ? renderAct() : null}
        </div>
      </main>

      {showEditorialChrome ? <EditorialFooter /> : null}
      {isUnsealed ? <VinylPlayer /> : null}
      <ChhotaMomoVault />
      <CustomCursor />
      {showEyesPrelude ? (
        <AsciiEyesOverlay
          onComplete={() => {
            setShowEyesPrelude(false);
            if (prevActRef.current === 3) {
              setDisplayedAct(3);
              releasePetals('fall');
              window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            }
          }}
        />
      ) : null}
      {showIntro ? (
        <BouquetIntro
          onStartExit={() => setIntroExiting(true)}
          onComplete={() => setShowIntro(false)}
        />
      ) : null}

      {curtainPhase !== 'idle' ? (
        <div
          className={`editorial-stage-curtain is-${curtainPhase}`}
          aria-hidden="true"
        >
          <div className="editorial-stage-curtain__valance" />
          <div className="editorial-stage-curtain__panel editorial-stage-curtain__panel--left" />
          <div className="editorial-stage-curtain__panel editorial-stage-curtain__panel--right" />
          <div className="editorial-stage-curtain__center">
            <span className="editorial-stage-curtain__folio font-meta">
              {CURTAIN_LABELS[curtainTarget].folio} &bull; VOL. 25.12
            </span>
            <span className="editorial-stage-curtain__title font-editorial">
              {CURTAIN_LABELS[curtainTarget].title}
            </span>
          </div>
        </div>
      ) : null}

      {toastMessage ? (
        <div className="editorial-toast" role="status" aria-live="polite">
          <span className="editorial-toast__tag">NOTE</span>
          <span className="editorial-toast__text">{toastMessage}</span>
        </div>
      ) : null}
    </div>
  );
}
