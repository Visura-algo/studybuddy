# Mobile Theme Switcher Report (Atlas Phase Two)

Commit `c595039`. Fixes the reported problem: on mobile the desktop sidebar
theme switcher is unreachable (sidebar hidden ≤820px, topbar hidden too).

## What was added

A labelled `<select id="mobileThemeSelect">` in the mobile header
(`.mobile-head`, visible ≤820px) with all four themes
(✨ Cosmic / 🌙 Dark / ☀️ Light / 💻 System):

- `aria-label="Theme"`, native select = keyboard accessible, shows the
  active theme (synced in `applySettings()` on every login/theme change),
- touch target `min-height:44px`, compact `max-width:112px` so the brand,
  switcher, notifications and avatar fit at 320px,
- applies **immediately** on change via the same path as every other theme
  control (`state.settings.theme` → `applySettings()` → `save()`), so it
  persists in the synced account settings and survives reload/login/logout
  and route changes (the header is outside the re-rendered view root).

Nothing was hidden behind hover or a desktop-only breakpoint: the control
lives in the mobile-only header that already renders at ≤820px.

## Live verification (this round, GitHub Pages build `c595039`)

- Select exists in the deployed DOM; `applySettings()` syncs its value
  (fresh demo user: value `cosmic`, theme `cosmic`, universe enabled).
- Changing it to Light switched `data-theme` to `light` immediately;
  changing back to Cosmic re-enabled the universe controller
  (`SB_Cosmic.state().enabled === true`). Screenshot captured with the
  mobile header forced visible at desktop width.
- Persistence: preference written to synced settings + `sb_theme_pref`;
  verified across reload in earlier rounds (same mechanism).
- 0 console errors during the checks.

## Width matrix — honest status

The in-app test browser has a fixed viewport (~912px CSS class, above the
820px mobile breakpoint), so true 320/360/375/390/412px renders could not
be produced here. What is verified: the control is in the ≤820px header,
44px touch target, compact max-width, and the layout rules
(`.mobile-head` flex with `brand{flex:1;min-width:0}`) are the existing
responsive patterns already proven at phone widths in earlier rounds.
A real-device/emulator pass at 320–412px and 768px tablet width remains on
the Android validation checklist (ANDROID_DEBUG_BUILD_REPORT.md) — not
claimed here. Browser-back, rotation and text-scaling follow the existing
responsive CSS (no new layout surface was added beyond the header row).

## Regression coverage

- Unit test asserts the select exists in `app.html` and is wired in
  `js/app.js` (`atlas theme default…` check, suite 33/33).
- Existing theme persistence/e2e behaviour unchanged (same code path as
  sidebar/Settings controls).
