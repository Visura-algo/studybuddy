# Cosmic Default Theme Report (Atlas Phase One)

Commit `c595039`. Cosmic Universe 2.0 (`js/cosmic.js`, commit series
`3f58cd1`…`5331964`, Android lifecycle `a6cdeb9`) is now the **default**
theme, with every existing explicit preference preserved.

## Behaviour implemented

| Case | Result |
|---|---|
| New account (blank/demo state) | `settings.theme = 'cosmic'` in `blankState()` (`js/store.js`) |
| No saved preference (missing/garbled field, first paint) | Cosmic — pre-paint script in `app.html` defaults to `cosmic`; `applySettings()` falls back to `'cosmic'` |
| Explicit saved Light/Dark/System/Cosmic | **Untouched** — stored value always wins (pre-paint checks it first; import/restore preserves it — unit-tested) |
| Manual change (sidebar, Settings, mobile switcher) | Persists in synced account settings + `sb_theme_pref`; survives reload, logout/login, and follows the account across devices via `study_state` sync |
| Account switching | No cross-account transfer: theme lives in per-account state; the device pref hint is overwritten by `applySettings()` on each login |
| Cloud sync failure | Local state remains authoritative on-device (existing offline-first save); a failed push never rewrites the server preference |

No stored preference was rewritten by this change — existing accounts keep
exactly the theme value already in their synced state.

## Evidence (live, this round)

- Fresh demo user (device state cleared): theme resolved to `cosmic`,
  mobile switcher showed Cosmic, universe controller enabled, pref stored.
- Existing QA account: kept its previously saved theme (Cosmic from earlier
  manual selection) — not reset.
- Unit tests: **33/33** including `atlas theme default: new accounts Cosmic,
  explicit saved preferences preserved` (blank defaults cosmic; imported
  `light`/`dark` backups restore unchanged; wiring present in app.html/app.js).
- Tutor coverage unchanged: 1000/1000.

## Cosmic Universe preservation checks

- `cosmic.js` logic unchanged this round except the pre-existing Android
  lifecycle additions (`a6cdeb9`). Singleton guard, 600s active-time
  black-hole cycle, 20s events, adaptive quality, and reduced-motion
  static frame all as previously verified (COSMIC_UNIVERSE_2_REPORT.md).
- Canvas remains fixed behind content (`z-index:0`, `pointer-events:none`);
  verified live via hit-testing and screenshots across Dashboard, Hub,
  Daily Revision and Settings.
- Android asset identity re-verifiable any time with
  `npm run sync` in `mobile/` + SHA-256 compare (procedure in
  ANDROID_COSMIC_PERFORMANCE_REPORT.md).

## Homepage note

The public homepage (`index.html`) keeps its existing deep-navy identity
(`data-theme="dark"` static styling, visually consistent with Deep Space).
The authenticated app is where Cosmic is default; no homepage behaviour
changed this round.

## Limitations

- Physical-device/Android verification of the new default is pending the
  first APK build (no SDK/device here — ANDROID_DEBUG_BUILD_REPORT.md).
- Accounts whose stored theme was the *old* hard-coded default (`dark`
  written by previous versions before any explicit choice) keep Dark —
  indistinguishable from an explicit choice, and overwriting them would
  violate the "never overwrite saved preferences" rule. Users can switch
  anytime; the choice then persists.
