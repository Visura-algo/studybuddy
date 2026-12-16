# ArrowStudy — Complete Mobile Experience Upgrade Report (2026-12-16)

## Pages inspected
Public homepage (`index.html`), app shell (all 24 routed views: dashboard, study hub,
curriculum, my syllabus, syllabus library + PDF viewer, textbook library, paper hub,
planner, tasks, exams, focus, notes, revision, daily revision, mistakes, AI tutor,
progress/analytics, achievements, pet, settings, saved), auth pages, notifications/profile
popovers, subject FAB/panel, More sheet, dialogs.

## Mobile layout problems discovered (360px CDP audit, before fixes)
1. Dashboard on mobile hid the study-overview panel and showed the desktop panels compressed;
   no greeting/progress/continue-learning composition existed.
2. Bottom nav: 4 primary slots + More; labels ("Paper Hub", "Pet Companion") truncated at 360px.
3. Mobile header: brand wordmark overlapped by the theme select ("ArrowSt…" clipped) with the
   subtitle wrapping under controls.
4. Dashboard quick-tools row overflowed its panel (buttons measured at right=417px on a 360px screen).
5. Demo toast rendered as a huge tall pill covering content; sat under the bottom nav zone.
6. Public homepage hero at ≤820px: the supplied artwork (with baked-in wordmark) was cropped by
   `background-size:cover`, and the lead text overlapped the artwork logo; CTAs clipped at right.
7. No `text-size-adjust` guard (mobile text inflation), inputs could trigger iOS zoom
   (now 16px on small screens), several fixed panels/popovers lacked viewport-relative widths.

## Repairs completed
- **Dedicated mobile home** (`js/app.js` mobile-home section, shown only ≤820px; desktop
  dashboard untouched): greeting hero with the user's first name and time-based greeting,
  live streak/XP/level/topics stats; overall-progress card (real % and counts, progress bar);
  **Continue Learning** (up to 3 real subjects — current focus subject first, then most
  recently studied, each with its real progress % and opening the correct curriculum route);
  **Quick Access** grid (Study, Paper Hub, Syllabus Library, Textbook Library, Daily Revision,
  Planner — all existing routes); Daily Revision card (real answered count 0–3, subject names,
  Start/Continue/complete states); Pet preview (actual pet emoji/name/type/stage/level/XP bar
  or choose-pet empty state); Upcoming deadlines + exams from real tasks (honest empty state).
- **Premium bottom nav:** Home / Study / Papers / Pet / Profile primary tabs (short i18n
  labels, active pill highlight, ≥54px touch targets, safe-area padding, active scale feedback)
  + More sheet preserving Planner, Revision, Library, AI Tutor, Progress, Achievements with a
  combined due-count badge. No destination was removed; no duplicate actions.
- **Header:** sticky blurred mobile header with safe-area inset; brand ellipsises correctly,
  subtitle hidden on mobile, theme select hidden ≤430px (theme remains in Settings), 38px avatar.
- **Public homepage hero (≤820px):** artwork now fits width (`100% auto`, top-anchored, full
  wordmark visible), `min-height:0` + flex-start removes the 60vh void, lead clears the artwork,
  CTAs stack full-width. Desktop hero unchanged.
- **Overflow/touch repairs:** `img/svg/canvas{max-width:100%}`, inline-form fields shrink/wrap,
  popovers/dialogs viewport-width capped, quick-tools grid `minmax(0,1fr)`, `text-size-adjust:100%`,
  16px form fonts on mobile (prevents iOS zoom), toast restyled as a compact card above the nav,
  landscape-short-viewport rules for pet/PDF viewers, extra 359px breakpoint (2-column quick grid).

## Buttons & navigation verified (CDP click-through at 360px)
Tab Study→Study hub, Papers→Paper Hub, Pet→Pet Companion, Profile→Settings, Home→Dashboard;
More sheet opens with all six remaining destinations and Planner→Planner; Continue Learning row
→Curriculum Hub for the correct subject; Quick Access Textbook Library→Textbook Library;
Daily card→Daily Revision. Each destination distinct; no duplicated actions found.

## Data integrations
All mobile-home figures read existing state/analytics (`computeAnalytics`, topic stats,
syllabus progress, daily peek, pet XP/stage) — no fabricated numbers; empty states for
no-subjects/no-pet/no-tasks. Auth, sync, pet progression, daily rules untouched.

## Viewports tested (Edge headless CDP with device emulation + screenshots)
320, 360, 430, 600, 768, 1280px widths. All 24 views audited at 360px: **0 content offenders**
on every view (document scroll width == viewport). Two form-heavy pages (Settings/Tasks) and the
public footer show an Edge-emulation `innerWidth` inflation (360→396) with `visualViewport`
confirmed at 360×740 scale 1 and screenshots showing content fitting — an emulation scrollbar
artifact, not content overflow (no non-fixed element exceeds the viewport; `text-size-adjust`
guard added regardless). Desktop 1280px screenshot confirms the unchanged sidebar dashboard.
Sinhala at 360px verified (labels fit; tutor coverage unchanged).

## Tests
core **33/33** · tutor **1000/1000** · cloud-read safety **13/13** · upgrade **20/20**
(new mobile test: mobile-home markup, tab routes, More destinations preserved, breakpoints,
en/si/ta key parity for new labels, public hero repair).

## Remaining issues
- Physical-device testing (real Android/iOS Safari, pinch/orientation) was not available;
  verification used Edge device emulation at six widths plus screenshots.
- The subject FAB still floats over content at bottom-right on mobile (pre-existing behaviour,
  kept intentionally; it is offset above the bottom nav).
- PDF viewer page controls verified by layout audit (0 offenders); deep page-by-page PDF
  navigation was not re-clicked on a physical device.

## Deployment
Branch `feat/mobile-upgrade` → PR → merge to `main` → GitHub Pages (SW `arrowstudy-v47`).
Exact SHAs and live verification in the delivery message.

## Addendum (platform-unification release, 2026-12-16)
- **Mobile background artwork:** `assets/images/mobile-bg.webp` (720×1280, 11,822 bytes) —
  original procedural cosmic art (deep navy gradient, soft blue/cyan nebula, starfield,
  darker quiet band behind content; no text or logos), generated locally with PIL (no paid
  service). Applied only at ≤820px as a `cover` body background under a navy gradient scrim
  with the theme colour as fallback; desktop hero/background unchanged. Verified at 360px:
  dashboard/papers audit 0 offenders, artwork visible subtly behind cards, text contrast
  unaffected. Precached with the app shell (SW `arrowstudy-v48`).
