# StudyX — UI/UX Audit & Design System (Redesign, Session 3)

## Audit of the previous UI (2026-12-09)
Strengths kept: dark/light themes, EN/SI/TA i18n, Supabase cloud accounts + Groq proxy,
1000-question & 100-conversation tutor quality, offline-first PWA, responsive base layout.

Problems found:
1. **Navigation:** one flat list of 10 items, no grouping; AI Tutor visually identical to everything else;
   Calendar+Tasks and Subjects+Syllabus were conflated; no Focus Centre or Resource Library entry points.
2. **Dashboard:** four equal stat boxes + two panels — no hierarchy, no personalised hero/goal,
   no per-subject progress, no recent materials, no upcoming exams+tasks combined, no quick actions.
3. **Onboarding:** none — new students landed on an empty dashboard with no level/language/subject setup.
   Sign-up password hint said "4 characters" while cloud accounts require 6.
4. **Visual system:** every card had equal weight; no elevation scale, no section eyebrows in-app,
   weak hover/press feedback, no `:focus-visible` rings, no reduced-motion handling.
5. **Mobile:** bottom nav worked but labels were tiny and ungrouped; tablet widths wasted the sidebar.

## Design system (this redesign)
- **Colour — dark:** deep navy `#050816` bg, `#0e1230` cards, `#151a3e` raised surfaces,
  purple `#7c6cff` → sky `#38bdf8` gradient accents, pink `#f472b6` tertiary. Muted text `#a6abd4` (≥7:1 on cards).
- **Colour — light:** white cards on `#f5f6fc`, soft lavender `#eef0ff` raised, ink `#171a38`, deeper brand `#6a5cff` for contrast.
- **Type scale:** page title 1.7rem/700 tight, panel titles 1.05rem, body 15px/1.55, micro 0.85rem muted.
  Headings `letter-spacing:-0.02em`. Numbers in timers use tabular figures.
- **Radius/elevation:** cards 18px, inputs 12px, pills 999px; shadows layered (card hover lift + soft shadow).
- **Components:** buttons (primary gradient / ghost / danger / sm / block, press-scale), cards, nav items
  (grouped sidebar with left indicator), chips & choice-cards (radio/checkbox), progress bars (animated width),
  inputs with focus ring, dialog overlay (onboarding), toast notifications, calendar, task items, charts (CSS bars + SVG ring).
- **Motion:** view fade-up on mount, staggered card entrances, progress transitions, dialog pop, hover lifts —
  all disabled under `prefers-reduced-motion`. No layout-shifting animations.
- **Layout:** grouped sidebar (Main / Study / Support / Insights) → icon rail ≤1100px → bottom nav ≤820px.
  Content max-width fluid with 34px gutters (16px mobile). Dashboard uses hero + stat row + 2-column module grid.
- **i18n resilience:** nav labels ellipsis-safe, flexible chip wrapping, min-width:0 on flex children;
  new strings added in EN/SI/TA (`js/i18n.js`).

## Navigation mapping (no fake features)
Dashboard · Calendar (Tasks view, calendar focus) · My Tasks (Tasks view, list focus) ·
My Subjects (Syllabus view, subjects focus) · Syllabus · AI Study Lab (notes, lab focus) ·
AI Tutor · Exam Centre · Revision Centre · Mistake Bank · Resource Library (notes, list focus) ·
Focus Centre (new real Pomodoro timer that logs study sessions) · Analytics · Settings.

## Onboarding
After first sign-up/login: name, O/L–A/L level, language, subject multi-select (the five defaults,
all pre-selected). Stored in `state.profile` (synced like everything else; demo skips it; skippable).

## Focus Centre liquid-glass repair (follow-up spec)
- Duplicated inner title/description removed — topbar heading is the single page heading.
- Glass system (`--glass-bg/border/hi`, backdrop blur + saturation, inset highlight) applied to
  panels/cards, hero panel, auth card, onboarding dialog and toast — same tokens, varied layouts.
- Glass-strong container for Focus: violet ambient gradient + top sheen; duration presets are one
  glass segmented control; timer ring enlarged (264px) with violet→cyan gradient + glow and the
  time text sized to fit *inside* the ring at all widths; glass subject select; pill Pause/Reset.
- Sidebar: Lucide icons (CDN, emoji fallback offline), group labels, hidden scrollbars,
  icon-rail only ≤900px (labels visible above, incl. small laptops), bottom nav ≤820px.
- Verified in browser: preset/start/pause/resume/reset/subject-change + accelerated finish logs a
  real session; console clean. Timer remains fully functional — no decorative controls.

## Homepage icon & branding refinement (owner spec)
- Hero heading is now the owner-supplied tagline **"Learn Better. Go Further."**, which also
  appears under the StudyBuddy logo (homepage header/footer, app auth + sidebar; mobile header).
- Homepage emoji icons replaced with Lucide (bot/calendar/book-open/refresh-ccw/flask-conical/
  trending-up/target/flame/home/list-checks/plus/menu) in rounded glass-violet containers;
  emoji remain only as offline fallbacks inside the icon elements.
- Default blue/underlined links removed homepage-wide: muted text, violet hover with animated
  gradient underline, focus-visible states retained; destinations unchanged.
- Liquid glass extended to homepage nav, dashboard-preview browser frame (sheen + blur),
  feature/step/pricing/FAQ cards. Layout, routes and all functionality preserved.

## Background images, quote library & Syllabus Library (owner spec)
- Real photos (Unsplash, resized/compressed locally under `assets/images/`, 11 images) are used
  selectively: homepage hero (library) + contact CTA (reading room), dashboard welcome band
  (study desk), quote card (landscape), auth showcase (university), Curriculum Hub header (books),
  Focus hero (forest light), Revision banner (night), Syllabus Library header (library hall) and
  per-subject syllabus card accents — always under a theme-aware ocean scrim (`--photo-scrim`),
  with the existing card colour as fallback if an image fails. Functional areas (planner,
  analytics, forms, chat) stay clean; hero/welcome/quote images are SW-precached, the rest are
  runtime-cached after first view to keep install light.
- The dashboard motivation card is the Daily Quote card: one quote per local calendar day
  (deterministic cycle in `store.js`, never the same two days running), authors only where well
  documented. Quotes live in the expandable `js/quotes-data.js` (64 quotes, 8 categories:
  Discipline/Consistency/Focus/Education/Success/Productivity/Personal Growth/Determination;
  originals credited to StudyBuddy). The ↻ button picks a different quote, saves it for the day
  (`sb_quote_pref_v1`, in-memory fallback if storage is unavailable) without changing the day's
  rotation date, and the `storage` event syncs the choice to other open tabs.
- **Syllabus Library** (separate nav section): official G.C.E. A/L syllabus PDFs preserved
  unmodified under `assets/syllabus/` with metadata in `js/syllabus-data.js` (subject, version,
  language, pages, source URL, retrieved/last-verified dates). Verified from NIE on 2026-12-10:
  Combined Mathematics (effective 2017, 84pp), Physics (implemented 2017, 72pp), ICT (effective
  2017, 63pp) — English medium. In-app viewer renders pages with vendored PDF.js
  (`assets/pdfjs/`, lazy-loaded; scroll/zoom/page-jump, lazy page rendering for memory) with
  download + open-in-new-tab fallbacks; file availability is HEAD-checked in the UI
  and unverifiable documents must be marked unavailable, never faked.

## Curriculum Hub restore — navigation, official hierarchies, Textbook Library (critical spec)
- Sidebar now leads with the required eight: Dashboard, Curriculum Hub, My Syllabus, Syllabus
  Library, Textbook Library, Daily Revision (+ Pet/Achievements in the tools group); the phone
  bottom bar carries Dashboard/Hub/My Syllabus/Syllabus Library/Daily/Pet, with textbooks and
  achievements one tap away via dashboard quick actions and the Pet page.
- Hub header carries the exact subtitle, O/L–A/L level selector, A/L stream chips
  (Physical/Biological Science split in the catalogue, not a generic “Science”), subject search,
  and completed/in-progress/remaining counts. Subject detail shows the **verified official
  hierarchy** for Combined Mathematics/Physics/ICT (`js/official-syllabus-data.js`, extracted
  from the preserved NIE PDFs): expandable units → topics → subtopics, each with a ☐/◐/☑
  tri-state control cycling Not Started → In Progress → Completed. Progress is stored in
  `state.officialProgress` (synced, survives logout/refresh; topic-title snapshots included so
  the server RPC can read eligibility from the DB). Progress % counts leaf items only.
- My Syllabus = the personal tracker, enhanced with topic search, status filter chips,
  per-subject completed/in-progress/remaining counts, continue-from-last-studied, and
  soft-remove (deselect keeps all progress; Add back restores the listing).
- Syllabus Library gained level/stream/subject/version filters. **Textbook Library** is a
  separate page: 4 verified NIE publications hosted locally (Physics Resource Book G12 2020,
  Combined Maths Practice Questions, Statics I, ICT Resource Book G13) with filters,
  Read Online (shared PDF.js viewer), Download, and source links; empty filters honestly
  show “Textbook not yet available.” Daily Revision eligibility includes official Completed
  topics in both engines (local `completedTopicsFor` + server `sb_get_daily_challenge` v2 in
  `20261213_official_daily.sql`); un-completing a topic removes future eligibility while
  revision history is preserved.

## Smart Daily Revision, XP & Pet Companion (master-spec build)
- **Daily Revision**: exactly 3 questions/day (Combined Mathematics, Physics, ICT — one each),
  drawn only from topics the student marked Completed in their syllabus tracking, matched to the
  validated original question bank (`js/question-bank.js`, 42 questions aligned to the NIE 2017
  syllabuses, each with explanation/hint/source). Locked subjects show the unlock message and are
  never substituted. One challenge per local calendar day, resumable, never regenerated.
- **Spaced repetition**: per-topic stage intervals 1/3/7/14/30 days; correct advances a stage,
  wrong resets to +1 day; selection prioritises overdue → weak → due → not-recent, avoiding
  yesterday's topics where possible. History is appended, never rewritten.
- **XP (server-authoritative for signed-in users)**: Postgres RPCs in
  `supabase/migrations/20261212_xp_daily.sql` own the balance — `xp_balances` + unique-per-user
  `xp_ledger` rows written only inside SECURITY DEFINER functions that re-validate the question,
  answer, hint flag and idempotency, with row locks for concurrency. `sb_get_daily_challenge`
  generates slots server-side from the stored synced topics + the seeded `daily_questions` table
  (correct answers are never exposed before submission); `sb_submit_daily_answer`,
  `sb_claim_weekly_bonus` (5 completed days/week → +25) and `sb_claim_milestone_bonus`
  (10/25/50 completed topics → +30 each) are the only award paths. Existing balances/transactions
  were migrated as opening ledger rows. Demo/local accounts keep the pure local engine
  (`awardXp` etc. in `store.js`); signed-in users record locally for SRS/history with
  `skipXp` and the server total always wins on sync. Residual trust note: topic completion itself
  still originates from the student's synced syllabus state (read server-side from the DB row,
  not from the claim request), and the JS question bank ships answers client-side for offline
  play — the server guarantees amounts/idempotency, not answer secrecy.
- **Pet Companion**: 6 pets (dragon/fox/owl/cat/panda/rabbit) built procedurally in Three.js
  (lazy-loaded only on the Pet page; emoji fallback if WebGL/CDN unavailable, never blocks the
  app). Stages Baby 1–5 / Growing 6–15 / Fully Grown 16+ change proportions with an evolution
  animation (no XP loss). Cosmetic-only skills (dance→legendary) and outfits (school→graduation)
  unlock by level; accessories glasses/scarf by level. No hunger/sickness/guilt mechanics.
  Achievements (6) are computed from verified activity and stored idempotently; dashboard shows
  compact Pet / Daily / Achievements widgets without displacing existing panels.
