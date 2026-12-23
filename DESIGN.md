# DESIGN.md — THE BHONDU EDIT (Vol. 25.12)

## Visual World
An editorial print-magazine keepsake that shifts from sunlit cotton paper (`editorial` theme, Acts 0–II) into cinema velvet (`twilight` theme, Acts III–V).

## Color Tokens (`src/styles/editorial.css`)

### Editorial (Light — Acts 0–II)
| Token | Value | Role |
|---|---|---|
| `--bg-page` | `#F7EDE2` | Warm cotton paper base |
| `--bg-surface` | `#FBF4EB` | Raised editorial plate / card |
| `--bg-blush` | `#F2B8CC` | Soft blush tint surface |
| `--bg-blush-soft` | `#F7D4E0` | Subtle placeholder plate fill |
| `--bg-lavender` | `#DDD0F0` | Occasional accent tint |
| `--ink-primary` | `#1A0E14` | Espresso-plum primary ink |
| `--ink-muted` | `#52303D` | Secondary/muted editorial copy |
| `--accent-rose` | `#A61C46` | Primary berry-rose accent |
| `--accent-berry` | `#8E153A` | Deep berry hover/active ink |
| `--accent-gold` | `#8C5832` | Warm brass metadata detail |
| `--rule-hairline` | `rgba(26, 14, 20, 0.18)` | 1px editorial dividing rule |
| `--rule-strong` | `rgba(26, 14, 20, 0.38)` | Emphasized masthead/section rule |

### Twilight (Dark — Acts III–V)
| Token | Value | Role |
|---|---|---|
| `--bg-page` | `#120910` | Deep velvet cinema base |
| `--bg-surface` | `#26101E` | Raised twilight plate |
| `--bg-blush` | `#3A162B` | Active dark blush surface |
| `--bg-blush-soft` | `#2E1223` | Subtle dark plate fill |
| `--ink-primary` | `#FFF6EE` | Warm ivory ink |
| `--ink-muted` | `#F7C8D8` | Soft rose-ivory secondary ink |
| `--accent-rose` | `#F7C8D8` | Twilight rose accent |
| `--accent-berry` | `#C92A58` | Deep berry control fill |
| `--accent-gold` | `#E6B88A` | Warm twilight highlight |
| `--rule-hairline` | `rgba(247, 200, 216, 0.22)` | 1px twilight dividing rule |
| `--rule-strong` | `rgba(247, 200, 216, 0.42)` | Emphasized twilight rule |

## Typography
| Voice | Family | Class / Usage |
|---|---|---|
| Display / Editorial | `Rosarivo` (digits from `Bellefair`) | `.font-editorial`, `--font-display`: mastheads, titles, dropcaps. One weight, never faux-bold; line-height at least `1.16` |
| Literary Body | `Lora` | `.font-literary`, `--font-body`: prose, captions, body copy (`16px` base, `1.65` line-height) |
| Meta / UI | `Lora` | `.font-meta`, `--font-label`: tracked capitals for folio bars and buttons (`>= 0.7rem`) |
| Handwritten Note | `La Belle Aurore` | `.font-handwritten`, `--font-hand`: personal notes, always sentence case |

## Component & Media Rules
- **Hairline geometry:** Sharp `1px`–`2px` corners on editorial plates and lightbox frames, with `1px` hairline rules.
- **Liquid glass (`src/styles/glass.css`, `src/utils/liquidGlass.ts`):** Only the chapter bar, the turntable and the video controls, because they float over the page or a clip. Text on glass always uses `--ink-primary`. Chromium with a mouse also bends the page at the rim; other browsers and phones get blur, tint and highlight. Reduced transparency gets a solid surface.
- **Finish:** Soft candlelight behind each page, photos as prints (`6px` corners, wine-tinted shadow, inner keyline), satin pill buttons.
- **Photo framing (`PlaceholderSlot`):** Always preserve natural orientation — `3:4` or `4:5` for portrait shots with `objectPosition` biased toward faces (`center 20%–26%`), `4:3` or `16:9` for landscape shots.
- **Vertical 9:16 video theater (`portraitReel`):** Render portrait MP4 clips whole (`object-fit: contain`) inside a centered `9:16` matte stage (`max-height: min(76vh, 660px)`) — never stretch or crop inside a `16:9` box.
- **Lightbox (`createPortal`):** Firsts Collage photos open in a full-viewport blurred-backdrop lightbox with smooth entrance/exit transitions, uncropped framing, `←` / `→` / `Esc` navigation, and side story notes.
- **Motion idea, a love letter being opened:** rose petals (`utils/petals.ts`) mark the seal break, chapter changes and the final signature; handwritten notes write themselves and photos develop once (`useKeepsakeReveals`); stars join into a heart behind the Act III title; "Open when" letters unfold.
- **Motion discipline:** Respect `prefers-reduced-motion: reduce`. Reveals run once, petals stop and remove their canvas. Keep endless loops for live audio EQ, candle flames/smoke, and user-triggered overlays (Bouquet, Heart Finale).
- **Editorial interludes (`.ed-interlude`):** Archive photos live organically between sections (pairs, asymmetric mixes, single features, party trio) rather than dumped in one grid at the end.

## Accessibility Baseline
- `:focus-visible` `2px solid var(--accent-rose)` with `3px` offset globally.
- Minimum UI meta font size: `0.7rem` (`~11.2px`).
- Native keyboard access on modals (`Escape` close, `ArrowLeft` / `ArrowRight` stepping) and `<video>` / `<audio>` controls.
- Persistent scroll-padding (`76px`) to prevent fixed nav overlap.
