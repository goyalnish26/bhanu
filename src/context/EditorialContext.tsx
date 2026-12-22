import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  ActId,
  AudioSeekRequest,
  EditorialContextValue,
  EditorialStats,
  TrackId,
} from '../types/editorial';

const ALL_ACTS: ActId[] = [0, 1, 2, 3, 4, 5];

const INITIAL_STATS: EditorialStats = {
  quizScore: 0,
  chosenFood: null,
  happyDanceUnlocked: false,
  candlesBlown: false,
  envelopesOpened: [],
};

const EditorialContext = createContext<EditorialContextValue | null>(null);

export function EditorialProvider({ children }: { children: ReactNode }) {
  const [currentAct, setCurrentActState] = useState<ActId>(0);
  const [isUnsealed, setIsUnsealedState] = useState<boolean>(false);
  const [activeTrackId, setActiveTrackId] = useState<TrackId>('teenage-dirtbag');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState<number>(0);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [seekRequest, setSeekRequest] = useState<AudioSeekRequest | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [momoTapCount, setMomoTapCount] = useState<number>(0);
  const [isVaultOpen, setIsVaultOpenState] = useState<boolean>(false);
  const [stats, setStats] = useState<EditorialStats>(INITIAL_STATS);

  const toastTimerRef = useRef<number | null>(null);
  const seekSeqRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 4200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const setCurrentAct = useCallback((act: ActId) => {
    setCurrentActState(act);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const syncScrollAct = useCallback((act: ActId) => {
    setCurrentActState(act);
  }, []);

  const setIsUnsealed = useCallback((unsealed: boolean) => {
    setIsUnsealedState(unsealed);
  }, []);

  const setActiveTrack = useCallback(
    (trackId: TrackId, autoPlay = true) => {
      if (trackId !== activeTrackId) {
        setAudioCurrentTime(0);
        setAudioDuration(0);
      }
      setActiveTrackId(trackId);
      if (autoPlay) {
        setIsPlaying(true);
      }
    },
    [activeTrackId],
  );

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const reportAudioProgress = useCallback((currentTime: number, duration: number) => {
    setAudioCurrentTime(Number.isFinite(currentTime) && currentTime >= 0 ? currentTime : 0);
    setAudioDuration(Number.isFinite(duration) && duration > 0 ? duration : 0);
  }, []);

  const seekTo = useCallback(
    (time: number, trackId?: TrackId) => {
      const targetTrack = trackId ?? activeTrackId;
      const safeTime = Number.isFinite(time) && time >= 0 ? time : 0;
      seekSeqRef.current += 1;

      if (targetTrack !== activeTrackId) {
        setAudioDuration(0);
        setActiveTrackId(targetTrack);
        setIsPlaying(true);
      }

      setAudioCurrentTime(safeTime);
      setSeekRequest({
        time: safeTime,
        trackId: targetTrack,
        seq: seekSeqRef.current,
      });
    },
    [activeTrackId],
  );

  const incrementMomoTap = useCallback(() => {
    setMomoTapCount((prev) => {
      const next = prev + 1;
      if (next >= 4) {
        setIsVaultOpenState(true);
        return next;
      }
      return next;
    });
  }, []);

  const setIsVaultOpen = useCallback((open: boolean) => {
    setIsVaultOpenState(open);
    if (!open) {
      setMomoTapCount(0);
    }
  }, []);

  const updateStats = useCallback((patch: Partial<EditorialStats>) => {
    setStats((prev) => ({ ...prev, ...patch }));
  }, []);

  const setQuizScore = useCallback((quizScore: number) => {
    setStats((prev) => ({ ...prev, quizScore }));
  }, []);

  const setChosenFood = useCallback((chosenFood: string) => {
    setStats((prev) => ({ ...prev, chosenFood }));
  }, []);

  const setHappyDanceUnlocked = useCallback((happyDanceUnlocked: boolean) => {
    setStats((prev) => ({ ...prev, happyDanceUnlocked }));
  }, []);

  const markCandlesBlown = useCallback(() => {
    setStats((prev) => ({ ...prev, candlesBlown: true }));
  }, []);

  const openEnvelope = useCallback((id: string) => {
    setStats((prev) => {
      if (prev.envelopesOpened.includes(id)) {
        return prev;
      }
      return {
        ...prev,
        envelopesOpened: [...prev.envelopesOpened, id],
      };
    });
  }, []);

  const unlockedActs = useMemo<ActId[]>(
    () => (isUnsealed ? ALL_ACTS : [0]),
    [isUnsealed],
  );

  const isTwilight = currentAct >= 3;

  const value = useMemo<EditorialContextValue>(
    () => ({
      currentAct,
      unlockedActs,
      isTwilight,
      isUnsealed,
      activeTrackId,
      isPlaying,
      audioCurrentTime,
      audioDuration,
      seekRequest,
      toastMessage,
      momoTapCount,
      isVaultOpen,
      stats,
      setCurrentAct,
      syncScrollAct,
      setIsUnsealed,
      setActiveTrack,
      togglePlay,
      setIsPlaying,
      reportAudioProgress,
      seekTo,
      showToast,
      incrementMomoTap,
      setIsVaultOpen,
      updateStats,
      setQuizScore,
      setChosenFood,
      setHappyDanceUnlocked,
      markCandlesBlown,
      openEnvelope,
    }),
    [
      currentAct,
      unlockedActs,
      isTwilight,
      isUnsealed,
      activeTrackId,
      isPlaying,
      audioCurrentTime,
      audioDuration,
      seekRequest,
      toastMessage,
      momoTapCount,
      isVaultOpen,
      stats,
      setCurrentAct,
      syncScrollAct,
      setIsUnsealed,
      setActiveTrack,
      togglePlay,
      reportAudioProgress,
      seekTo,
      showToast,
      incrementMomoTap,
      setIsVaultOpen,
      updateStats,
      setQuizScore,
      setChosenFood,
      setHappyDanceUnlocked,
      markCandlesBlown,
      openEnvelope,
    ],
  );

  return (
    <EditorialContext.Provider value={value}>
      {children}
    </EditorialContext.Provider>
  );
}

export function useEditorial(): EditorialContextValue {
  const ctx = useContext(EditorialContext);
  if (!ctx) {
    throw new Error('useEditorial must be used within an EditorialProvider');
  }
  return ctx;
}
