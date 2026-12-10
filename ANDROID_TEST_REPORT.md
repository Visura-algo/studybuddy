# StudyBuddy — Android Test Report

- **Website commit tested:** `fcc6db1` (live on GitHub Pages)
- **Android project:** `mobile/android/` (Capacitor, package `com.studybuddy.app`)
- **Build machine caveat (read first):** this development machine has
  Node/npm but **no JDK and no Android SDK/emulator**. The Android project
  was scaffolded and code-reviewed, but **no APK was compiled and no
  emulator or physical-device test was performed.** Nothing below claims
  otherwise; §Android lists exactly what remains to run.

## Web tests (executed, evidence)

| Suite | Result |
|---|---|
| `node tests/core.test.js` | **30/30 passed** (28 pre-existing + Hub-progress regression + widget-snapshot safety) |
| `node tests/tutor-coverage.js` | **1000/1000 passed** |
| `node --check js/app.js / js/store.js / mobile/scripts/prepare-www.js` | OK |
| Capacitor staging: `npm run sync` in `mobile/` | OK — staged 76 files / 44.7 MB into `www/`, `cap sync android` finished successfully |

### Live browser verification (GitHub Pages, Chromium, 11 Dec 2026 run)

All checks passed with **0 console errors**:

1. `app.html` serves the new Cosmic theme button
   (`[data-theme-set][data-val="cosmic"]` present in the sidebar).
2. Clicking it sets `documentElement.dataset.theme === "cosmic"`, computed
   body background `rgb(5, 11, 24)` (= Deep Space `#050B18` exactly), and
   `localStorage sb_theme_pref === "cosmic"`.
3. After a full reload the theme is still `cosmic` (persistence across
   reloads/routes via the existing settings + pre-paint script).
4. Hub-progress helper live in the deployed bundle: the screenshot scenario
   (8 official completions of 67 items, zero personal topics) returns
   `{source:'official', pct:12, completed:8, total:67, showPersonalFraction:false}`
   — the 12% is now the headline and no `0/0` is rendered (verified:
   Curriculum Hub page text contains no `0/0`; 53 subject cards render).
5. `sw.js` live version is `studybuddy-v30`.
6. `/download/` is live: correct title, download button present but
   **disabled** (“coming soon” — see release report), widget section present.
7. Homepage nav contains the `📱 Android app` link to `download/`.

Not re-run in this round: the earlier 200-check student simulation
(question bank/hosting/security suites) — its code paths were untouched
except the areas covered above; the core/tutor suites re-ran in full.

## Android tests

### Done (static, this machine)

- `cap add android` scaffold generated; `cap sync android` succeeds against
  the staged `www/` bundle (asset copy + plugin update OK). This validates
  the npm/Capacitor side only — **not** Gradle compilation.
- Code review against the Part 13 checklist (see per-item status below) and
  the security checklist in `ANDROID_SECURITY_AUDIT.md`.
- Snapshot-safety unit test (web side of the bridge): no answers/options/
  question text/tokens in the payload the widgets receive.

### NOT done — requires JDK + Android SDK (build machine / Android Studio)

Per Part 13 items 14–24, **none of the following has been executed yet**;
status is “implemented, pending first build”:

| # | Item | Implementation status |
|---|---|---|
| 14 | Android navigation (incl. Back→Dashboard) | Code complete; device-verify |
| 15 | All three widgets render | Code complete; compile+device-verify |
| 16 | Widget resizing | declared `resizeMode` + `onAppWidgetOptionsChanged`; verify |
| 17 | Widget refresh (push / WorkManager / ↻) | Code complete; verify timing under battery saver |
| 18 | Logout + account switching clears widgets | Code path reviewed; verify on device |
| 19 | Offline behaviour (bundled assets, pending-sync label) | Packaged by design; verify airplane-mode launch |
| 20 | APK fresh installation | **Not built yet** |
| 21 | APK upgrades | **Not built yet** (needs two signed builds) |
| 22 | Download page | ✅ Live (button disabled until release exists) |
| 23 | Account isolation (widgets + app) | Web-side proven previously; Android-side verify |
| 24 | Android security review | Design/code audit done; `apksigner`/tap-forgery checks pending first build |

Also pending: emulator run, physical-device run (explicitly **not**
performed — no device was available), R8 release-build smoke test
(login + widget push under minification), OEM launcher widget-picker check.

## Known limitations at this commit

- No APK exists yet, so the download page button is disabled by design.
- Widget task toggles use flip semantics applied on next app open (see
  ANDROID_ARCHITECTURE.md).
- Background widget refresh timing is OS-governed (WorkManager ~6h +
  30-min widget period floor); freshness is always labelled on-widget.
