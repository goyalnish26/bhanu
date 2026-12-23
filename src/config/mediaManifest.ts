import type { MediaSlotConfig, TrackId, VinylTrack } from '../types/editorial';

/**
 * Central Media Manifest for THE BHONDU EDIT — Vol. 25.12
 *
 * How to add real photos, videos, and audio later:
 * 1. Create `public/media/` at the project root (`d:\programs\bhondu\public\media\`).
 * 2. Drop your files inside `public/media/` (for example, `cover-portrait.webp`).
 * 3. Set the corresponding `src` below to `'/media/your-filename.ext'`.
 *    Leave `src: ''` to render the editorial [PLACEHOLDER: ...] frame cleanly.
 */
export const MEDIA_SLOTS = {
  // Act 1 — Magazine Cover & Happy Dance
  coverPortrait: {
    key: 'coverPortrait',
    kind: 'image',
    label: 'Cover Portrait of Bhondu',
    src: '/media/cover-portrait.webp',
    hint: 'Drop a high-res vertical portrait at public/media/cover-portrait.webp',
  },
  happyDanceVideo: {
    key: 'happyDanceVideo',
    kind: 'video',
    label: 'Post-Bite Happy Dance Reel',
    src: '/media/happy-food-dance.mp4',
    hint: 'Portrait 9:16 happy food dance clip at public/media/happy-food-dance.mp4',
  },

  // Act 2 — Editorial Spreads
  aiesecBlindfoldVideo: {
    key: 'aiesecBlindfoldVideo',
    kind: 'video',
    label: 'AIESEC Onboarding Blindfolded Game Video',
    src: '/media/aiesec-blindfold.mp4',
    hint: 'AIESEC onboarding game clip at public/media/aiesec-blindfold.mp4',
  },
  bikeTrainingVideo: {
    key: 'bikeTrainingVideo',
    kind: 'video',
    label: "Friend's Bike Training Video",
    src: '/media/bike-training.mp4',
    hint: 'Bike training vertical reel at public/media/bike-training.mp4',
  },
  dandiyaNightPhoto: {
    key: 'dandiyaNightPhoto',
    kind: 'image',
    label: 'Last Year Dandiya Night',
    src: '/media/dandiya-last-year.webp',
    hint: 'Drop your Dandiya Night snapshot at public/media/dandiya-last-year.webp',
  },
  dandiyaYearTwoPhoto: {
    key: 'dandiyaYearTwoPhoto',
    kind: 'image',
    label: 'This Year Dandiya Night',
    src: '/media/dandiya-this-year.webp',
    hint: 'Drop this year Dandiya snapshot at public/media/dandiya-this-year.webp',
  },
  firstDateGolgappePhoto: {
    key: 'firstDateGolgappePhoto',
    kind: 'image',
    label: 'First Date Golgappe Photo',
    // [PLACEHOLDER: First Date Golgappe Photo] -> e.g. '/media/first-date-golgappe.webp'
    src: '',
    hint: 'Drop the golgappe date photo at public/media/first-date-golgappe.webp',
  },
  friendsBikePhoto: {
    key: 'friendsBikePhoto',
    kind: 'image',
    label: "Friend's Bike Training Photo",
    src: '/media/friends-bike-training.webp',
    hint: 'Drop the bike training photo at public/media/friends-bike-training.webp',
  },
  bikeHelmetsPhoto: {
    key: 'bikeHelmetsPhoto',
    kind: 'image',
    label: 'Helmet Squad — Same Day Outtake',
    src: '/media/bike-helmets-us.webp',
    hint: 'Helmet ride photo at public/media/bike-helmets-us.webp',
  },
  tasm2MoviePhoto: {
    key: 'tasm2MoviePhoto',
    kind: 'image',
    label: 'The Amazing Spider-Man 2 Movie Day',
    src: '/media/tasm2-movie.webp',
    hint: 'Movie day photo at public/media/tasm2-movie.webp',
  },
  cookingSandwichPhoto: {
    key: 'cookingSandwichPhoto',
    kind: 'image',
    label: 'Caramelized Onion Sandwich',
    src: '/media/caramelized-onion-sandwich.webp',
    hint: 'Her 5/5 caramelized onion sandwich photo at public/media/caramelized-onion-sandwich.webp',
  },

  // Act 2 — Smriti Van Rainy Day Strip
  smritiVanUmbrella: {
    key: 'smritiVanUmbrella',
    kind: 'image',
    label: 'Smriti Van — Pink Umbrella Bridge',
    src: '/media/smriti-van-umbrella.webp',
    hint: 'Smriti Van umbrella shot at public/media/smriti-van-umbrella.webp',
  },
  smritiVanPark: {
    key: 'smritiVanPark',
    kind: 'image',
    label: 'Smriti Van — Green Canopy',
    src: '/media/smriti-van-park.webp',
    hint: 'Smriti Van park shot at public/media/smriti-van-park.webp',
  },
  smritiVanPeek: {
    key: 'smritiVanPeek',
    kind: 'image',
    label: 'Smriti Van — Raincoat Peek',
    src: '/media/smriti-van-peek.webp',
    hint: 'Smriti Van goofy raincoat peek at public/media/smriti-van-peek.webp',
  },

  // Act 3 — The Romantic Shift & Care Kit
  herEyesBanner: {
    key: 'herEyesBanner',
    kind: 'image',
    label: 'Golden Hour — Her Eyes',
    src: '/media/her-eyes.webp',
    hint: 'Wide 16:9 eyes portrait at public/media/her-eyes.webp',
  },
  herEyesVideo: {
    key: 'herEyesVideo',
    kind: 'video',
    label: 'Her Eyes — Live ASCII Reference Video',
    src: '/media/her-eyes-video.mp4?v=3',
    hint: 'Landscape 16:9 reference video for the pre-Twilight ASCII Eyes sequence at public/media/her-eyes-video.mp4',
  },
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
    label: 'Jal Mahal Pillar — Bike & Both Helmets',
    src: '/media/jal-mahal-winter.webp',
    hint: 'Jal Mahal morning pillar photo at public/media/jal-mahal-winter.webp',
  },
  jalMahalVideo: {
    key: 'jalMahalVideo',
    kind: 'video',
    label: 'Jal Mahal Pillar — Morning Reel',
    src: '/media/jal-mahal-video.mp4',
    hint: 'Jal Mahal morning pillar vertical reel at public/media/jal-mahal-video.mp4',
  },
  udaipurLakePhoto: {
    key: 'udaipurLakePhoto',
    kind: 'image',
    label: 'Udaipur — Lake & Hills Postcard',
    src: '/media/udaipur-lake.webp',
    hint: 'Udaipur lakefront photo at public/media/udaipur-lake.webp',
  },
  careVoiceNote: {
    key: 'careVoiceNote',
    kind: 'audio',
    label: 'Voice Note / Audio',
    // [PLACEHOLDER: Voice Note / Audio] -> e.g. '/media/open-when-sad-voice.mp3'
    src: '',
    hint: 'Drop your comforting voice note at public/media/open-when-sad-voice.mp3',
  },

  // Act 4 — Birthday Room Portrait & Diwali Chaos
  birthdayBalloonsPhoto: {
    key: 'birthdayBalloonsPhoto',
    kind: 'image',
    label: 'Heart Balloons & Bouquet — Birthday Mood',
    src: '/media/birthday-balloons.webp',
    hint: 'Birthday balloons portrait at public/media/birthday-balloons.webp',
  },
  diwaliPatakhaVideo: {
    key: 'diwaliPatakhaVideo',
    kind: 'video',
    label: 'Diwali Firecracker Chaos Reel',
    src: '/media/diwali-patakha.mp4',
    hint: 'Diwali firecracker escape vertical reel at public/media/diwali-patakha.mp4',
  },

  // Act 5 — Feb 11 Cinema & Keepsake Finale
  feb11ProposeVideo: {
    key: 'feb11ProposeVideo',
    kind: 'video',
    label: 'Feb 11 Propose Day Video — Saree & "OK Jaanu" on Car Speakers',
    src: '/media/feb-11-propose-day.mp4',
    hint: 'Portrait 9:16 Feb 11 Propose Day video at public/media/feb-11-propose-day.mp4',
  },

  // Act 5 — The Contact Sheet Archive (All remaining plates)
  archiveDigicam: {
    key: 'archiveDigicam',
    kind: 'image',
    label: 'Digicam Flash — The It Couple',
    src: '/media/archive-digicam.webp',
    hint: 'Archive photo at public/media/archive-digicam.webp',
  },
  archiveFavUs: {
    key: 'archiveFavUs',
    kind: 'image',
    label: 'Favorite Photo of Us',
    src: '/media/archive-fav-us.webp',
    hint: 'Archive photo at public/media/archive-fav-us.webp',
  },
  archiveFestiveClose: {
    key: 'archiveFestiveClose',
    kind: 'image',
    label: 'Festive Evening — Looking Up',
    src: '/media/archive-festive-close.webp',
    hint: 'Archive photo at public/media/archive-festive-close.webp',
  },
  archiveFestiveHug: {
    key: 'archiveFestiveHug',
    kind: 'image',
    label: 'Festive Evening — Close & Warm',
    src: '/media/archive-festive-hug.webp',
    hint: 'Archive photo at public/media/archive-festive-hug.webp',
  },
  archiveFestiveMirror1: {
    key: 'archiveFestiveMirror1',
    kind: 'image',
    label: 'Festive Mirror Selfie — Laughing',
    src: '/media/archive-festive-mirror-1.webp',
    hint: 'Archive photo at public/media/archive-festive-mirror-1.webp',
  },
  archiveFestiveMirror2: {
    key: 'archiveFestiveMirror2',
    kind: 'image',
    label: 'Festive Mirror Selfie — Cheeky',
    src: '/media/archive-festive-mirror-2.webp',
    hint: 'Archive photo at public/media/archive-festive-mirror-2.webp',
  },
  archiveDandiyaPout: {
    key: 'archiveDandiyaPout',
    kind: 'image',
    label: 'Dandiya Canopy — Pout Edition',
    src: '/media/archive-dandiya-pout.webp',
    hint: 'Archive photo at public/media/archive-dandiya-pout.webp',
  },
  archiveNightOut: {
    key: 'archiveNightOut',
    kind: 'image',
    label: 'Dressed Up Night Out',
    src: '/media/archive-night-out.webp',
    hint: 'Archive photo at public/media/archive-night-out.webp',
  },
  archiveMirrorGreen: {
    key: 'archiveMirrorGreen',
    kind: 'image',
    label: 'Wavy Mirror Selfie',
    src: '/media/archive-mirror-green.webp',
    hint: 'Archive photo at public/media/archive-mirror-green.webp',
  },
  archiveConcert: {
    key: 'archiveConcert',
    kind: 'image',
    label: 'Concert Night by the Barricade',
    src: '/media/archive-concert.webp',
    hint: 'Archive photo at public/media/archive-concert.webp',
  },
  archiveSunflowers: {
    key: 'archiveSunflowers',
    kind: 'image',
    label: 'Sunflowers & Glasses Candid',
    src: '/media/archive-sunflowers.webp',
    hint: 'Archive photo at public/media/archive-sunflowers.webp',
  },
  archivePuffer: {
    key: 'archivePuffer',
    kind: 'image',
    label: 'Roadside Puffer & Glasses',
    src: '/media/archive-puffer.webp',
    hint: 'Archive photo at public/media/archive-puffer.webp',
  },
  archiveBikeScarf: {
    key: 'archiveBikeScarf',
    kind: 'image',
    label: 'Red Scarf & Bike Night',
    src: '/media/archive-bike-scarf.webp',
    hint: 'Archive photo at public/media/archive-bike-scarf.webp',
  },
  archiveFairyLights: {
    key: 'archiveFairyLights',
    kind: 'image',
    label: 'Petal Walkway & Fairy Lights',
    src: '/media/archive-fairy-lights.webp',
    hint: 'Archive photo at public/media/archive-fairy-lights.webp',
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
    label: 'Cute Micro-Clip & Chhota Momo Outtake',
    src: '/media/vault-cute-clip.mp4',
    hint: 'Cute vertical video clip at public/media/vault-cute-clip.mp4',
  },
  vaultGoofyFaceOne: {
    key: 'vaultGoofyFaceOne',
    kind: 'image',
    label: 'Goofy Face Outtake #01 — Pink Helmet',
    src: '/media/vault-goofy-1.webp',
    hint: 'Drop goofy candid #1 at public/media/vault-goofy-1.webp',
  },
  vaultGoofyFaceTwo: {
    key: 'vaultGoofyFaceTwo',
    kind: 'image',
    label: 'Goofy Face Outtake #02 — Raincoat Mode',
    src: '/media/vault-goofy-2.webp',
    hint: 'Drop goofy candid #2 at public/media/vault-goofy-2.webp',
  },
  vaultHiKids: {
    key: 'vaultHiKids',
    kind: 'image',
    label: 'Hi Kids, This Is Your Mom',
    src: '/media/vault-hi-kids.webp',
    hint: 'Bonus bike-night candid at public/media/vault-hi-kids.webp',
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
