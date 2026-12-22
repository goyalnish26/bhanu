import type { MediaSlotConfig, TrackId, VinylTrack } from '../types/editorial';

/**
 * Central Media Manifest for THE BHONDU EDIT — Vol. 25.12
 *
 * How to add real photos, videos, and audio later:
 * 1. Create `public/media/` at the project root (`d:\programs\bhondu\public\media\`).
 * 2. Drop your files inside `public/media/` (for example, `cover-portrait.jpg`).
 * 3. Set the corresponding `src` below to `'/media/your-filename.ext'`.
 *    Leave `src: ''` to render the editorial [PLACEHOLDER: ...] frame cleanly.
 */
export const MEDIA_SLOTS = {
  // Act 1 — Magazine Cover
  coverPortrait: {
    key: 'coverPortrait',
    kind: 'image',
    label: 'Cover Portrait of Bhondu',
    // [PLACEHOLDER: Cover Portrait of Bhondu] -> e.g. '/media/cover-portrait.jpg'
    src: '',
    hint: 'Drop a high-res vertical portrait at public/media/cover-portrait.jpg',
  },

  // Act 2 — Editorial Spreads
  aiesecBlindfoldVideo: {
    key: 'aiesecBlindfoldVideo',
    kind: 'video',
    label: 'AIESEC Onboarding Blindfolded Game Video',
    // [PLACEHOLDER: AIESEC Onboarding Blindfolded Game Video] -> e.g. '/media/aiesec-blindfold.mp4'
    src: '',
    hint: 'Drop the AIESEC onboarding game clip at public/media/aiesec-blindfold.mp4',
  },
  dandiyaNightPhoto: {
    key: 'dandiyaNightPhoto',
    kind: 'image',
    label: 'Dandiya Night Photo',
    // [PLACEHOLDER: Dandiya Night Photo] -> e.g. '/media/dandiya-night.jpg'
    src: '',
    hint: 'Drop your Dandiya Night snapshot at public/media/dandiya-night.jpg',
  },
  firstDateGolgappePhoto: {
    key: 'firstDateGolgappePhoto',
    kind: 'image',
    label: 'First Date Golgappe Photo',
    // [PLACEHOLDER: First Date Golgappe Photo] -> e.g. '/media/first-date-golgappe.jpg'
    src: '',
    hint: 'Drop the golgappe date photo at public/media/first-date-golgappe.jpg',
  },
  friendsBikePhoto: {
    key: 'friendsBikePhoto',
    kind: 'image',
    label: "Friend's Bike Training Photo",
    // [PLACEHOLDER: Friend's Bike Training Photo] -> e.g. '/media/friends-bike-training.jpg'
    src: '',
    hint: 'Drop the bike training photo at public/media/friends-bike-training.jpg',
  },
  cookingSandwichPhoto: {
    key: 'cookingSandwichPhoto',
    kind: 'image',
    label: 'Cooking / Sandwich Photo',
    // [PLACEHOLDER: Cooking / Sandwich Photo] -> e.g. '/media/caramelized-onion-sandwich.jpg'
    src: '',
    hint: 'Drop her 5/5 caramelized onion sandwich photo at public/media/caramelized-onion-sandwich.jpg',
  },

  // Act 3 — The Romantic Shift & Care Kit
  okJaanuAudioCue: {
    key: 'okJaanuAudioCue',
    kind: 'audio',
    label: 'Audio Cue — "OK Jaanu" Title Track',
    src: '/media/ok-jaanu.mp3',
    hint: 'Audio file at public/media/ok-jaanu.mp3',
  },
  jalMahalWinterPhoto: {
    key: 'jalMahalWinterPhoto',
    kind: 'image',
    label: 'Jal Mahal / Winter Photo',
    // [PLACEHOLDER: Jal Mahal / Winter Photo] -> e.g. '/media/jal-mahal-winter.jpg'
    src: '',
    hint: 'Drop the Jal Mahal winter evening photo at public/media/jal-mahal-winter.jpg',
  },
  careVoiceNote: {
    key: 'careVoiceNote',
    kind: 'audio',
    label: 'Voice Note / Audio',
    // [PLACEHOLDER: Voice Note / Audio] -> e.g. '/media/open-when-sad-voice.mp3'
    src: '',
    hint: 'Drop your comforting voice note at public/media/open-when-sad-voice.mp3',
  },

  // Act 5 — Feb 11 Cinema & Keepsake Finale
  feb11ProposeVideo: {
    key: 'feb11ProposeVideo',
    kind: 'video',
    label: 'Feb 11 Propose Day Video — Saree & "OK Jaanu" on Car Speakers',
    // [PLACEHOLDER: Feb 11 Propose Day Video — Saree & "OK Jaanu" on Car Speakers] -> e.g. '/media/feb-11-propose-day.mp4'
    src: '',
    hint: 'Drop the Feb 11 Propose Day saree video at public/media/feb-11-propose-day.mp4',
  },

  // Persistent Vinyl Player Tracks (local audio files in public/media/)
  trackLastFirstKiss: {
    key: 'trackLastFirstKiss',
    kind: 'audio',
    label: 'Last First Kiss — One Direction',
    src: '/media/last-first-kiss.mp3',
    hint: 'Audio file at public/media/last-first-kiss.mp3',
  },
  trackStealMyGirl: {
    key: 'trackStealMyGirl',
    kind: 'audio',
    label: 'Steal My Girl — One Direction',
    src: '/media/steal-my-girl.m4a',
    hint: 'Audio file at public/media/steal-my-girl.m4a',
  },
  trackWhatMakesYouBeautiful: {
    key: 'trackWhatMakesYouBeautiful',
    kind: 'audio',
    label: 'What Makes You Beautiful — One Direction',
    src: '/media/what-makes-you-beautiful.mp3',
    hint: 'Audio file at public/media/what-makes-you-beautiful.mp3',
  },
  trackTeenageDirtbag: {
    key: 'trackTeenageDirtbag',
    kind: 'audio',
    label: 'Teenage Dirtbag — Wheatus',
    src: '/media/teenage-dirtbag.mp3',
    hint: 'Audio file at public/media/teenage-dirtbag.mp3',
  },
  trackOkJaanu: {
    key: 'trackOkJaanu',
    kind: 'audio',
    label: 'OK Jaanu Title Track',
    src: '/media/ok-jaanu.mp3',
    hint: 'Audio file at public/media/ok-jaanu.mp3',
  },

  // Chhota Momo Vault Easter Egg
  vaultBlooperReel: {
    key: 'vaultBlooperReel',
    kind: 'video',
    label: 'Bloopers, Goofy Faces & Doggo Song Clips',
    // [PLACEHOLDER: Bloopers, Goofy Faces & Doggo Song Clips] -> e.g. '/media/vault-bloopers.mp4'
    src: '',
    hint: 'Drop blooper reel at public/media/vault-bloopers.mp4',
  },
  vaultGoofyFaceOne: {
    key: 'vaultGoofyFaceOne',
    kind: 'image',
    label: 'Goofy Face Outtake #01',
    // [PLACEHOLDER: Goofy Face Outtake #01] -> e.g. '/media/vault-goofy-1.jpg'
    src: '',
    hint: 'Drop goofy candid #1 at public/media/vault-goofy-1.jpg',
  },
  vaultGoofyFaceTwo: {
    key: 'vaultGoofyFaceTwo',
    kind: 'image',
    label: 'Goofy Face Outtake #02',
    // [PLACEHOLDER: Goofy Face Outtake #02] -> e.g. '/media/vault-goofy-2.jpg'
    src: '',
    hint: 'Drop goofy candid #2 at public/media/vault-goofy-2.jpg',
  },
  vaultDoggoSong: {
    key: 'vaultDoggoSong',
    kind: 'audio',
    label: 'Doggo Song Voice Memo',
    // [PLACEHOLDER: Doggo Song Voice Memo] -> e.g. '/media/vault-doggo-song.mp3'
    src: '',
    hint: 'Drop the doggo song recording at public/media/vault-doggo-song.mp3',
  },
} as const satisfies Record<string, MediaSlotConfig>;

export type MediaSlotKey = keyof typeof MEDIA_SLOTS;

export const VINYL_TRACKS: VinylTrack[] = [
  {
    id: 'last-first-kiss',
    title: 'Last First Kiss',
    artist: 'One Direction • Take Me Home Era',
    placeholderLabel: MEDIA_SLOTS.trackLastFirstKiss.label,
    src: MEDIA_SLOTS.trackLastFirstKiss.src,
    mood: 'Intro • Soft 1D',
  },
  {
    id: 'steal-my-girl',
    title: 'Steal My Girl',
    artist: 'One Direction • Four Era',
    placeholderLabel: MEDIA_SLOTS.trackStealMyGirl.label,
    src: MEDIA_SLOTS.trackStealMyGirl.src,
    mood: '1D Anthem',
  },
  {
    id: 'what-makes-you-beautiful',
    title: 'What Makes You Beautiful',
    artist: 'One Direction • Up All Night',
    placeholderLabel: MEDIA_SLOTS.trackWhatMakesYouBeautiful.label,
    src: MEDIA_SLOTS.trackWhatMakesYouBeautiful.src,
    mood: 'Classic 1D',
  },
  {
    id: 'teenage-dirtbag',
    title: 'Teenage Dirtbag',
    artist: 'Wheatus • Noel Archive',
    placeholderLabel: MEDIA_SLOTS.trackTeenageDirtbag.label,
    src: MEDIA_SLOTS.trackTeenageDirtbag.src,
    mood: 'Noel Throwback',
    toastOnSelect: "Hi Noel, I've got 2 tickets to Iron Maiden baby.",
  },
  {
    id: 'ok-jaanu',
    title: 'OK Jaanu Title Track',
    artist: 'A.R. Rahman • Shared Earphones',
    placeholderLabel: MEDIA_SLOTS.trackOkJaanu.label,
    src: MEDIA_SLOTS.trackOkJaanu.src,
    mood: 'Twilight Ride',
  },
];

export function getVinylTrack(id: TrackId): VinylTrack {
  return VINYL_TRACKS.find((track) => track.id === id) ?? VINYL_TRACKS[0];
}
