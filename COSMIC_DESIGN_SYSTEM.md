# StudyBuddy — Cosmic Design System

Cosmic Study Mode is an **additional selectable theme** alongside the existing
Light / Dark / System themes. It does not replace them, and no content,
layout or behaviour changes between themes — only tokens and decoration.

## Palette (exact)

| Token | Value | Used for |
|---|---|---|
| Deep Space | `#050B18` | Page background (`--bg`) |
| Midnight Navy | `#0A1428` | Secondary background (`--bg2`), widget surfaces |
| Nebula Blue | `#142B4D` | Raised cards (`--card2`), inputs hover |
| Cosmic Purple | `#6545B8` | Primary brand (`--brand`), gradient start |
| Stellar Cyan | `#35C6E8` | Accent (`--brand2`), gradient end, orbit highlights |
| Aurora Violet | `#9B7CFF` | Tertiary accent (`--brand3`), borders/glows |
| Starlight | `#EAF4FF` | Primary text (`--text`) |
| Muted Text | `#A8BCD4` | Secondary text (`--muted`) |

Implementation: `:root` tokens in `styles.css` under
`[data-theme="cosmic"]`, glass tokens tinted violet/cyan, photo scrims
re-tinted to Deep Space. The same palette is mirrored natively in
`mobile/android/.../res/values/widget_colors.xml` (sb_*) so the app and the
home-screen widgets are visually one system.

## Decorative elements (web)

- **Starfield**: sparse static radial-gradient stars layered into
  `body::before` (only under `[data-theme="cosmic"]`). No animation, no
  extra network requests, no scroll jank.
- **Nebula washes**: three large, very soft radial gradients (Cosmic Purple /
  Stellar Cyan at low alpha) — deliberately subtle; text contrast is
  unchanged (Starlight on Deep Space ≈ 15:1, Muted `#A8BCD4` on Deep Space
  ≈ 8:1, both above WCAG AA for normal text).
- **Welcome band**: the dashboard hero gets a purple→cyan nebula gradient
  under Cosmic only.
- **Orbital helpers**: `.orbit-ring` (ring + orbiting dot) and `.planet-dot`
  utility classes for page accents; purely decorative (`aria-hidden` where
  used), never carrying meaning.
- Subject cards in the Curriculum Hub already use per-subject colours; under
  Cosmic they sit on the nebula card surface unchanged in structure.

## Rules honoured

- **No excessive gradients/neon**: one brand gradient (purple→cyan) reused
  everywhere; glow confined to small accents (orbit dot, focus rings).
- **Reduced motion**: `@media (prefers-reduced-motion: reduce)` disables
  animations/transitions globally for users who opt out — the starfield is
  static so nothing is lost.
- **Persistence**: theme choice is stored exactly like the other themes
  (`state.settings.theme`, synced in the account state; `sb_theme_pref` for
  the pre-paint script in `app.html`, which now also accepts `cosmic`).
- **System theme unaffected**: `system` still resolves to light/dark from the
  OS; `cosmic` is only applied when explicitly selected.
- **No layout changes**: identical DOM/layout in all themes; widget-disable
  widths and overflow rules from the previous design pass are untouched.

## Android counterparts

- App icon: adaptive icon with a Cosmic planet (Stellar Cyan planet, Aurora
  Violet orbit, moon dot) on Deep Space (`res/drawable-v24/ic_launcher_foreground.xml`,
  background `#050B18`).
- Splash: Capacitor launch theme over the bundled web app; Deep Space
  background comes from the same icon background colour.
- Widgets: Midnight Navy surfaces, Nebula Blue raised rows, Stellar Cyan
  progress (purple→cyan gradient bar), Starlight/Muted text — see
  `ANDROID_WIDGETS.md`.

## Accessibility notes

- Touch targets: widget rows/buttons/`Open` chips are ≥36dp with 48dp list
  rows; web theme buttons keep their existing ≥36px targets.
- Colour is never the only signal: progress always shows numeric % and
  counts alongside bars; widget statuses use text (✓/●/🔒) plus labels.
- EN/SI/TA layouts were verified in the previous responsive pass and are
  unaffected (theme switch changes colours only).
