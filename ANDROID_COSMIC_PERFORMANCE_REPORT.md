# StudyBuddy — Android Cosmic Performance Report

Cosmic Universe 2.0 (`js/cosmic.js`, deployed web commit `f2d60da`,
Android integration commit `a6cdeb9`) inside the Capacitor Android app
(`mobile/android/`, package `com.studybuddy.app`).

## Honest headline

**No physical-device or emulator measurements exist yet.** This development
machine has no JDK, no Android SDK and no device/emulator available
(tooling checks this session), so the app has not been compiled or run on
Android here. This report therefore separates three kinds of evidence:

1. **Measured** — on the live website in Chromium (same `cosmic.js`,
   byte-identical file in the APK assets, SHA-256
   `311DEF11…B738` both sides, verified after `cap sync`).
2. **By construction** — behaviour guaranteed by the controller code paths
   (reviewed + unit-tested scheduler/lifecycle logic).
3. **To measure on device** — exact protocol + pass criteria for the first
   build (ANDROID_BUILD_GUIDE.md steps).

Nothing below claims physical-device compatibility.

## How Cosmic runs in Android (integration audit)

| Requirement | Implementation | Status |
|---|---|---|
| Same implementation as web | APK assets contain the identical `js/cosmic.js` (SHA-256 match after `npm run sync`); `prepare-www.js` stages `js/**` by allowlist | ✅ Verified (hash) |
| One controller across navigation | Single-page app: canvas + controller live in `app.html` above all routes; SPA view switches never reload the page. Singleton guard (`__SB_COSMIC_INSTANCE__`) returns the existing instance on any duplicate inclusion — verified live by re-injecting the script (same object) | ✅ Verified (web) |
| 600s / 20s black-hole timing | Pure scheduler ticks only while Cosmic on + visible + animating; dt clamped 0.1s/frame | ✅ Unit-tested (Node, 32/32 suite) |
| Pause in background | `MainActivity.onPause` → `SB_Cosmic.setNativeSuspended(true)`: RAF cancelled, scheduler ticks stop, timestamps reset on resume. WebView/BridgeActivity also pauses rendering natively. `visibilitychange` covers browser-tab hiding identically | ✅ Hooks verified live (web JS simulation: clock + countdown froze exactly while suspended, resumed cleanly) |
| Resources released when hidden | Suspend cancels RAF (no timers/loops continue); sprites (7 rocks, 2 planets, 3 nebulae, 1 hole disk ≈ 26 KB JS + small offscreen canvases) stay allocated for instant resume — bounded, no growth | ✅ By construction |
| Behind content, no touch theft | `#cosmicCanvas`: fixed, z-index 0 (app layers are z-index 1), `pointer-events:none` — verified in-browser via `elementFromPoint` returning nav buttons, never the canvas. Same CSS ships in the APK | ✅ Verified (web); device spot-check pending |
| Theme persistence | Existing `sb_theme_pref` + synced `settings.theme`; pre-paint script accepts `cosmic`. WebView localStorage persists in the app data dir across restarts | ✅ Web-verified; device restart check pending |
| Reduced motion | `prefers-reduced-motion` → static single frame, no loop/events. Android WebView media queries follow the system animator setting | ✅ Web-verified logic; device toggle check pending |
| Back navigation | `OnBackPressedDispatcher` → showView('dashboard') via JS; no reload, no new controller. Deep links/widget taps route through the same `showView` | ✅ Code-reviewed; device check pending |

## Frame rate

- **Desktop web (measured):** controller runs one RAF loop; in the test
  harness the tab was frame-throttled (~1 fps when not visibly rendered),
  during which the adaptive-quality EMA still behaved correctly (quality
  1.0 → 0.75 → 0.5) and the active-seconds clock advanced only by clamped
  dt — i.e. slow frames degrade particle counts, never timing accuracy.
- **By construction (Android WebView):** visible-tab RAF runs at display
  rate with hardware acceleration (default on for WebView); draw calls per
  frame are bounded: ≤190 stars + ≤14 asteroids + ≤3 planets + ≤5 nebula
  images + ≤2 meteors, all pre-rendered sprites (no per-frame blur/gradient
  work except meteor trails). Counts drop on small viewports; DPR ≤ 2.
- **To measure on device:** `adb shell dumpsys gfxinfo <pkg> framestats`
  over 60s idle on Dashboard + Hub; pass = median frame ≤16.7ms on a
  mid-range device, no jank spikes during black-hole event; repeat with
  Cosmic on/off to isolate cost. Also record `SB_Cosmic.state().quality`
  via remote WebView debugging to confirm adaptive tiers engage on low-end
  hardware rather than dropping frames.

## Memory usage

- **By construction:** one canvas at viewport×DPR (≤2) plus 13 small
  offscreen sprites; scene arrays are fixed-size (seeded once per resize,
  asteroids replaced in place). No per-frame allocations in hot paths
  beyond meteor gradients. Suspend keeps the sprite set (bounded,
  low-single-digit MB) — deliberate trade for instant resume; nothing
  accumulates over time or across navigations (singleton).
- **To measure on device:** `adb shell dumpsys meminfo <pkg>` before/after
  10 min Cosmic use + one black-hole event; pass = no growth trend,
  WebView PSS within ~15 MB of the Cosmic-off baseline.

## Battery consumption

- **By construction:** loop runs only when Cosmic + foreground + visible;
  background = RAF cancelled via both WebView pause and the explicit
  native suspend hook; WorkManager widget refresh never touches the
  network or tokens. No continuous timers exist outside RAF.
- **To measure on device:** `adb shell dumpsys batterystats` (or Battery
  Historian) over a fixed 15-min session, Cosmic on vs off, same page;
  pass = Cosmic-on idle drain within ~1.5× of Cosmic-off, and zero
  measurable drain while backgrounded (suspended).

## Background ↔ foreground transitions

- **Measured (web simulation of the exact native calls):**
  `setNativeSuspended(true)` froze both `loopClock` and `activeSeconds`
  bit-exactly over 2.5s; `setNativeSuspended(false)` resumed with the
  clock advancing and **no catch-up jump** (timestamp reset + dt clamp).
  A running black-hole event pauses mid-event rather than skipping.
- **To measure on device:** Home → wait 60s → reopen: universe resumes
  smoothly, countdown continued from the pre-background value, no burst
  of pet/asteroid jumps, no duplicate event after return.

## Theme switching

- **Measured (web):** Cosmic→Dark cancels the loop and hides the canvas
  (computed `display:none` until Cosmic re-selected); back to Cosmic
  resumes with retained countdown progress; selection persisted across
  full reloads. Settings select + sidebar ✨ both drive it. Android uses
  the identical settings state + WebView storage.
- **To measure on device:** switch themes in-app, force-stop + relaunch,
  confirm Cosmic (if selected) starts enabled and Light/Dark/System show
  no canvas and no loop cost (`state().enabled === false`).

## Touch interaction

- **Measured (web):** canvas computed style `pointer-events:none`, fixed,
  z-index 0; hit-testing over nav buttons returns the buttons. All pages
  verified tappable (Hub, Daily Revision answers, Settings).
- **To measure on device:** tap-through sanity on Dashboard/Daily Revision
  (answer buttons, sidebar, PDF viewer controls) with Cosmic on.

## Reduced-motion behaviour

- **By construction:** `prefers-reduced-motion: reduce` → no RAF loop, one
  static universe frame (stars/asteroids/planets/nebula drawn once), no
  meteors, no black-hole events, countdown does not advance. Live media
  query changes are handled (`onMqChange`). Android: WebView follows the
  OS “remove animations” setting for this media query in modern WebViews.
- **To measure on device:** enable system reduce-animations, launch app
  with Cosmic selected → static scene, no motion; disable → animation
  resumes. Confirm `state().reducedMotion === true` while enabled.

## Open device-test checklist (first APK build)

From ANDROID_BUILD_GUIDE.md: debug build → the measurements above
(framestats, meminfo, batterystats, lifecycle/touch/theme/reduced-motion
pass) on emulator **and** one physical phone → record results in
ANDROID_TEST_REPORT.md → only then signed release + download-page
activation. Until that run, treat all Android performance numbers above
as design targets, not results.
