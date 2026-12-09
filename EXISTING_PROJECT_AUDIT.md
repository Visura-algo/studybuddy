# StudyX (→ StudyBuddy) — Existing Project Audit

_Phase 0 deliverable · Audited 2026-12-10 · Baseline commit `419a506` (origin/main synced, tree clean except untracked `DESIGN.md`)_
_Verified this session: `node tests/core.test.js` 11/11, `node tests/tutor-coverage.js` 1000/1000, `node --check` clean._

## 1. What exists today
A vanilla HTML/CSS/JS single-page app (`index.html` + `styles.css` + `js/app.js` UI + `js/store.js` pure logic
+ `js/i18n.js` translations + `js/config.js` Supabase public config), served from GitHub Pages
(`visura-algo.github.io/studyx/`, repo `Visura-algo/studyx`). No build step, no framework, no bundler.
Backend: Supabase (Auth + Postgres `study_state` JSON sync, schema in `backend/schema.sql`) and a
Supabase Edge Function `tutor-ai` proxying Groq with a server-side secret. PWA via `manifest.webmanifest` + `sw.js`.
Browser extension MV3 in `extension/` (Quick Capture to extension-local storage). Capacitor config in `mobile/` (not built).
Docs in repo root (`README/PROJECT_STATUS/DECISIONS/CHANGELOG/BLOCKERS/DESIGN` + `backend/README`, `mobile/README`, `extension/README`).
Visible test pages: `tutor-check.html` (1000 questions), `tutor-conversations.html` (100 conversations).

## 2. Feature classification
Legend: **R** reusable as-is · **I** reusable after improvement · **X** requires replacement · **P** partial/incomplete · **B** broken · **N** not implemented

| Area | State | Evidence / notes |
|---|---|---|
| Auth (Supabase email/password + session restore) | R | Live-verified; local fallback accounts registry too (`app.js` initAuth) |
| Cloud sync (whole-state JSON, last-write-wins) | I | Works; conflicts lose data. Granular tables exist in SQL but unused by web sync |
| Dashboard | I | Works (stats, goals list, weekly chart, log session) — redesign in progress (hero/goals/subjects/recent/quick actions) |
| Calendar & Tasks | I | CRUD, month view, filters. **No recurring tasks, no carryover history, no reminders** (spec Part 09.1 gaps) |
| Subjects (5 defaults + add/delete, colours) | I | Defaults Maths/Bio/Physics/Chem/ICT; no O/L–A/L/University levels or per-subject dashboards yet |
| Syllabus tracker | I | Units→topics checklist + progress %. No subtopics, no mastery/revision status, no verified curriculum structure |
| AI Study Lab (notes + summarise + flashcards-from-text) | I | Text only. **No PDF/image/webpage ingestion** (needs Supabase Storage + extraction pipeline) |
| AI Tutor (built-in lessons + notes/cards search + follow-ups) | R/I | 1000/1000 coverage questions, 100/100 conversations. Rule-based; long-tail needs cloud |
| Cloud AI (Groq via Edge Function proxy) | R | Verified live 200 + anonymous 401; model fallbacks for retired Groq names |
| Exam Centre (countdowns + flashcard quizzes) | I | No past-paper library, no timed mode, no stored exam attempts beyond scores |
| Revision Centre (SM-2 SRS) | R | Tested scheduling; due queue + decks work |
| Mistake Bank | I | Basic log/review; no categories, topic links, scheduled reviews, recurrence stats |
| Analytics | I | Weekly/by-subject/streak from sessions; no monthly/topic-mastery trends |
| Resource Library | P | Notes serve as resources; no files/folders/previews (needs Storage phase) |
| Focus Centre | N→implementing | Pomodoro timer logging real sessions (this redesign) |
| Onboarding (level/language/subjects) | N→implementing | Profile overlay added this redesign; curriculum/timezone/notifications later |
| Public homepage (separate from app) | N→implementing | `home.html` added (not yet the `/` route — root swap needs deployment approval) |
| PWA offline (SW cache + localStorage state) | I | App shell cached; **no IndexedDB/sync queue** — whole-state push only, debounced |
| Browser extension Quick Capture | P | Captures to extension storage only; **no push to workspace** (needs cloud sync API) |
| Mobile apps | N | PWA installable today; Capacitor config only, no native builds (iOS needs paid account) |
| i18n EN/SI/TA | R/I | Broad UI coverage; new redesign strings must be added in all 3 (EN fallback otherwise) |
| Themes dark/light | R/I | Persisted; redesign retokens to spec palette |
| Accessibility | P | Focus rings + labels exist; progress bars lack ARIA, some icon buttons small targets |

**Broken:** nothing known-broken in deployed build (all suites green; live cloud/AI verified 2026-12-09).
Known sharp edges: whole-document sync can overwrite concurrent edits on two devices;
sign-up password placeholder said 4 chars while Supabase needs 6 (fixed in redesign copy);
SW asset cache requires version bumps per deploy (process now documented).

## 3. Architecture assessment
- **Strengths:** zero-build (fast iteration, no supply-chain risk), pure `store.js` is framework-free and
  Node-testable (becomes the shared-logic core), local-first (works offline/file), Supabase RLS + server-side
  AI key done right, honest fallbacks everywhere.
- **Conflicts with target architecture (Part 05):** no Next.js/React/TS, no monorepo packages, no Dexie/IndexedDB,
  sync is JSON-blob not per-record with operation IDs, no Supabase Storage documents, no shared types package.
- **Migration strategy (safe, incremental — do NOT big-bang):**
  1. Keep vanilla app as the shipping product; extract `store.js` logic/types into `packages/shared-logic` shape
     only when a second consumer (mobile/extension sync) actually needs it.
  2. Data: keep `study_state` JSON as transport; add granular tables per module as features need them
     (IDs are non-UUID client strings → mint UUIDs + id-map table at migration time; never rewrite user rows in place).
  3. Routing: add `home.html` marketing page now; swap `/` → homepage and app → `/app` route only with a
     redirect from old root + SW version bump + deployment approval (Phase 12 gate).
  4. Framework migration (Next.js/React/TS) only as a deliberate later phase with parity tests —
     the current test suites (core + 1000q + 100 conversations + jsdom smoke) become the parity harness.
  5. Offline: add IndexedDB/Dexie behind the existing `save()/loadState()` seam when sync queue (Part 11) is built.

## 4. Data & deployment inventory
- Supabase project `studybuddy` (Singapore): Auth, 11 tables with RLS (`backend/schema.sql`), Edge Function `tutor-ai`,
  secret `GROQ_API_KEY` (owner-pasted, agent-blind). Public anon key in `js/config.js` (by design, RLS-protected).
- GitHub Pages from `main` root; repo `Visura-algo/studyx`; local folder `studybuddy/` (name intentionally unchanged locally).
- Local test accounts exist in Supabase from verification (`cloudtest-*@studybuddy.local`) — harmless, deletable by owner.
- Deployment currently publishes on `git push` → Pages build (~1 min). This redesign is **local-only until owner approves publishing** (spec gate).

## 5. Risks
Minors' data (privacy review before any ads/analytics — none present), Groq free-tier rate limits,
whole-state sync conflicts, dependency on jsDelivr CDN for supabase-js (offline fallback covers it),
GitHub Pages path `/studyx/` branding debt (repo rename already done once; another rename churns links).
