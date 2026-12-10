# StudyBuddy — Cosmic Universe 2.0 Delivery Report

- **Site commits:** `3f58cd1` (controller) · `0fec426` (visual polish) ·
  `86a7499` (QA hooks) · `5331964` (spawn zones) — live on GitHub Pages
- **Cost:** $0. Canvas 2D + locally generated sprites only. No new
  dependencies, APIs, images or services. Three.js is used only by the
  existing Pet page (untouched) — the universe itself is plain Canvas 2D.

## 1. Summary of changes

Cosmic Mode is now a living background behind the whole app: twinkling
starfield, slowly drifting nebula clouds, distant planets (one ringed),
continuously floating/rotating asteroids entering and leaving the viewport,
occasional meteors, and a black-hole event every **600 seconds of active
Cosmic Mode** shown for ~20 seconds with a purple/cyan accretion disk and a
lightweight gravitational swirl applied to nearby stars/asteroids at draw
time. Everything renders on one fixed canvas **behind** all interface
layers (`pointer-events:none`), so studying, navigation and inputs are
never affected.

## 2. Files created

- `js/cosmic.js` — the single reusable Cosmic Universe controller (UMD:
  pure scheduler exportable to Node for tests; browser auto-init).

## 3. Files modified

- `app.html` — `#cosmicCanvas` element; loads `js/cosmic.js` before `app.js`.
- `styles.css` — canvas layer rule (fixed, z-index 0, only under
  `[data-theme="cosmic"]`); Cosmic CSS star dots removed (canvas draws the
  starfield now), static nebula washes kept as the no-JS fallback.
- `js/app.js` — `applySettings()` notifies the controller
  (`SB_Cosmic.setEnabled(...)`), idempotent with the controller's own
  MutationObserver on `data-theme`.
- `sw.js` — cache `studybuddy-v31`; `js/cosmic.js` precached.
- `tests/core.test.js` — scheduler regression test (31 tests total).

No feature code, routes, data or theme persistence changed. Light/Dark/
System are byte-for-byte the previous behaviour; Cosmic remains the same
fourth persisted choice.

## 4. Animation architecture

One controller (`SB_Cosmic`), one `requestAnimationFrame` loop, one canvas:

- **Sprites pre-rendered once** to offscreen canvases: 7 irregular rocky
  asteroids (seeded jagged polygons, craters/facets, subtle cyan/violet rim
  light), a ringed gas giant + a rocky planet (banding, terminator shadow),
  3 nebula sprites (layered radial gradients), and the black-hole disk
  (accretion bands + photon ring + dark horizon + lensing smear). Frames
  only `drawImage`/`rotate` — no per-frame gradients except meteor trails.
- **Layers back→front:** nebulae → stars (twinkle by sine phase) → planets →
  black hole → asteroids (far→near depth: size/alpha/speed/rotation all
  scale with depth, independent directions, respawn at edges) → meteors.
- **Scheduling inside the loop only** (no pile-up of timers/ intervals):
  meteor spawns every 9–20 active seconds (max 2 concurrent); black-hole
  timing by the pure scheduler (below). `destroy()` cancels the RAF and
  removes listeners/observers; normal theme-off stops the loop.

## 5. Black-hole scheduling implementation

`createHoleScheduler` (pure, Node-tested):

- Accumulates **active seconds only** — the loop ticks it solely while
  Cosmic is on, the tab is visible and animation is running; theme-off
  pauses with the value retained, route changes never reset it (single
  app-lifetime controller; verified live: clock kept increasing across
  Dashboard → Curriculum Hub → Daily Revision → Settings).
- Per-frame `dt` clamped to 0.1s, and rAF naturally pauses on hidden tabs
  (+ explicit `visibilitychange` stop/resume with timestamp reset) — so
  returning from an inactive tab cannot fast-forward or double-trigger.
- At 600 active seconds: one event spawns at a randomized safe position in
  the main content area (never behind the opaque sidebar), fades in 2.5s
  (smoothstep), holds, fades out over the last 2.5s, total ~20s, then the
  counter resets and the cycle repeats. Single-instance enforced in both
  scheduler and controller (`trigger()` while active returns false).
- Gravitational illusion: stars/asteroids within ~2.6× the horizon radius
  get a tangential bend + slight inward pull at draw time, scaled by event
  alpha — no physics simulation.

## 6. Performance optimizations

- DPR capped at 2; particle counts tiered by viewport area (desktop
  ~73–190 stars / 8–14 asteroids; mobile fewer) — counts verified live
  (73 stars, 8 asteroids at the test viewport).
- **Adaptive quality:** frame-time EMA reduces draw counts (1.0 → 0.75 →
  0.5) under sustained slow frames and recovers when headroom returns
  (observed live in the throttled test browser: quality stepped down
  automatically while timers stayed correct via dt clamping).
- No blur filters, no per-frame allocations in hot loops beyond meteor
  gradients, sprite reuse everywhere. `prefers-reduced-motion`: the loop
  never starts — a single static universe frame is drawn (and redrawn on
  resize/theme-enable), events/meteors/twinkle are off. Canvas is
  `aria-hidden`, `pointer-events:none`, z-index 0 under the app's z-index 1
  layers (verified: `elementFromPoint` over nav buttons returns the button,
  never the canvas).

## 7. Desktop testing results (live GitHub Pages, Chromium)

- Universe renders behind Dashboard, Curriculum Hub, Daily Revision and
  Settings (screenshots inspected; card text fully readable).
- Black hole: manual trigger → disk visible glowing through glass panels;
  second trigger rejected; alpha at 19s = 0.34 (fade-out working); end →
  inactive. **600s cycle verified end-to-end** by parking the accumulator
  at 599.95 active seconds and letting real frames cross it → event fired.
- Meteor: spawned via test hook → streak visibly captured in screenshot;
  natural spawns occur on the 9–20s active clock in the same loop.
- Theme switching: Cosmic→Dark disables + hides canvas (computed
  `display` correct); back to Cosmic resumes; choice persists across
  reload (`sb_theme_pref=cosmic` pre-paint). Navigation does not reset the
  countdown. **0 console errors** across all runs.
- Suites: core **31/31**, tutor coverage **1000/1000**, syntax checks OK.

## 8. Mobile testing results

- **Not device-tested** (no physical phone/emulator available here, same
  constraint as the Android work). By construction: counts drop on small
  viewports, canvas resizes with the window (debounced re-seed), DPR caps
  at 2, and the Android WebView runs the same bundled `cosmic.js`
  (confirmed included by the `prepare-www.js` allowlist over `js/`).
  Desktop-viewport rendering was verified at 912px class widths in the
  in-app browser. A real-device pass remains on the Android checklist
  (ANDROID_TEST_REPORT.md).

## 9. Existing test-suite results

- `node tests/core.test.js` → **31/31** (incl. new scheduler suite:
  600s trigger, 20s end + reset, repeat cycle, disabled-pause, 3600s-gap
  clamp to 0.1s, single-instance).
- `node tests/tutor-coverage.js` → **1000/1000**.
- Live regression: login/demo, Hub, Daily Revision rendering, theme
  persistence — all passed with 0 console errors (see §7).

## 10. Remaining limitations

- The 10-minute timer counts **active** seconds by design: hidden tabs,
  non-Cosmic themes and reduced-motion pause it (per spec §7). A student
  who keeps Cosmic on screen will see the event every 10 minutes of use.
- The black hole sits behind the UI (spec requirement), so it reads as
  glow/disk edges through the translucent panels rather than a fullscreen
  takeover — intentional, and it can never cover text or controls.
- Homepage (`/`) and the download page keep the previous static Cosmic
  styling; the living universe runs in the app (`app.html`, all routes).
- Harness caveat: the in-app test browser throttles `requestAnimationFrame`
  when not visibly rendered (~1 fps), so long-duration visuals were
  verified with the controller's deterministic test hooks
  (`SB_Cosmic.forTest`) plus real-frame cycle crossing — the scheduler
  itself is unit-proven in Node. On a normally-visible browser tab the
  loop runs at display rate.
