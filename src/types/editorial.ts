export type ActId = 0 | 1 | 2 | 3 | 4 | 5;

export type TrackId =
  | 'last-first-kiss'
  | 'steal-my-girl'
  | 'what-makes-you-beautiful'
  | 'teenage-dirtbag'
  | 'ok-jaanu';

export type MediaKind = 'image' | 'video' | 'audio';

export interface MediaSlotConfig {
  key: string;
  kind: MediaKind;
  label: string;
  /** Optional path relative to public/, e.g. '/media/cover-portrait.webp'. Leave '' for placeholder mode. */
  src: string;
  /** Helpful guidance for dropping the final asset into public/media/. */
  hint: string;
}

export interface VinylTrack {
  id: TrackId;
  title: string;
  artist: string;
  placeholderLabel: string;
  src: string;
  mood: string;
  toastOnSelect?: string;
}

export interface EditorialStats {
  quizScore: number;
  chosenFood: string | null;
  happyDanceUnlocked: boolean;
  candlesBlown: boolean;
  envelopesOpened: string[];
}

export interface AudioSeekRequest {
  time: number;
  trackId: TrackId;
  seq: number;
}

export interface EditorialState {
  currentAct: ActId;
  unlockedActs: ActId[];
  isTwilight: boolean;
  isUnsealed: boolean;
  activeTrackId: TrackId;
  isPlaying: boolean;
  audioCurrentTime: number;
  audioDuration: number;
  seekRequest: AudioSeekRequest | null;
  toastMessage: string | null;
  momoTapCount: number;
  isVaultOpen: boolean;
  stats: EditorialStats;
}

export interface EditorialContextValue extends EditorialState {
  setCurrentAct: (act: ActId) => void;
  syncScrollAct: (act: ActId) => void;
  setIsUnsealed: (unsealed: boolean) => void;
  setActiveTrack: (trackId: TrackId, autoPlay?: boolean) => void;
  togglePlay: () => void;
  setIsPlaying: (playing: boolean) => void;
  reportAudioProgress: (currentTime: number, duration: number) => void;
  seekTo: (time: number, trackId?: TrackId) => void;
  showToast: (msg: string) => void;
  incrementMomoTap: () => void;
  setIsVaultOpen: (open: boolean) => void;
  updateStats: (patch: Partial<EditorialStats>) => void;
  setQuizScore: (score: number) => void;
  setChosenFood: (food: string) => void;
  setHappyDanceUnlocked: (unlocked: boolean) => void;
  markCandlesBlown: () => void;
  openEnvelope: (id: string) => void;
}
