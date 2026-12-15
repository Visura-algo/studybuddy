# ArrowStudy — Project Status

_Last updated: 2026-12-16 — Final release-readiness assessment (independent re-verification)_

## Release verdict
**READY for the core web release as deployed** (commit `66f3c7a` on `main`, GitHub Pages).
Community remains hard-disabled until server RLS is verified on a test project (see blockers).
Evidence below was re-executed this pass; nothing is marked passed without a run.

## Automatic Revision-to-Flashcard (2026-12-16, local commit — not pushed/deployed)
- Answering a Daily Revision question now auto-creates/updates a flashcard in the existing
  Flashcards system (`ensureRevisionFlashcard` in js/store.js): front = original question text
  (notation preserved), back = correct answer, short note = concise explanation from the question
  bank, associated subject (resolved to the student's personal subject), topic, revision date and
  last result. Dedupe by revision question id (fallback: normalised front text); incorrect answers
  drop the card to due-now with lapses+1; correct re-answers preserve SRS history/schedule.
- UI: "Revision Flashcards" panel inside the Flashcards (Revision Centre) view with subject/topic,
  previous result, next-review status, Review-now/Edit/Delete, plus a revision-only filter toggle;
  toast confirmation ("Added to Flashcards" / "Flashcard updated") after each daily answer.
  New strings in en/si/ta; SW cache v36.
- Tests: upgrade **14/14** (3 new: creation+SRS fields, dedupe/history/incorrect-priority,
  incorrect-first-answer + note truncation), core 33/33, tutor 1000/1000, cloud-read safety 13/13.
  Browser E2E (demo): answered a daily question (incorrect) → card created with correct back +
  note + immediate due date, toast shown, persisted after reload, Revision Flashcards panel lists it.
- Not tested live: cloud daily-answer path against Supabase (logic identical locally; server RPC
  untouched). No push/deploy performed for this change.

## Personalized Learning + Smart Daily Revision + FAB (2026-12-16, local branch — PR pending)
- **Permanent no-repeat daily engine** (`js/store.js`): every assigned question is recorded in
  `state.questionAssignments` (plus all historical slots/history counted); generation excludes
  used ids **and** normalised fingerprints, reserves picks within the set, rotates fairly across
  the student's active bank-backed subjects (max 3/day), and reports `exhausted` instead of ever
  repeating. Sets are stable per local day. Server-side backstop created as repo migration
  `20261217_daily_assignments.sql` (unique(user_id,question_id) + atomic RPCs) with a pgTAP suite
  at `supabase/tests/daily_assignment_test.sql` — **neither applied nor executed** (no test DB).
- **Floating subject shortcut:** circular ➕📚 button (bottom-right, clear of mobile nav) opens a
  subject panel: current subjects, archived/restore, add catalogue subjects filtered by the
  student's level/stream; removal archives via confirm and preserves all history; applies instantly.
- **Filtering:** subject dropdowns/dashboard rings/daily generation now exclude archived subjects.
- **Onboarding/settings:** O/L requires ≥1 subject; profile createdAt/updatedAt timestamps;
  register page O/L min-1 enforced. SW v37.
- **Tests:** upgrade **16/16** (new: 6-day no-repeat + stability + ledger, exhaustion + deselect/
  restore), core 33/33, tutor 1000/1000, C0 13/13. Browser: FAB remove→archive kept data→restore;
  daily set identical after reload with assignments recorded. Live cloud/RLS/device: NOT VERIFIED.

## Final verification mission — PR #4 backend audit (2026-12-16, branch updated, NOT merged)
- **Defect found & fixed:** the personalized-daily commit `b5cad42` omitted the FAB markup/CSS
  (`app.html` subjectFab/subjectPanel + `styles.css` rules were left unstaged; JS was null-safe so
  nothing crashed, but the shortcut was absent). Now staged/committed with the verification fixes;
  browser-verified present and functional.
- **Migration audit (`20261217_daily_assignments.sql`):** schema/PK uniqueness/RLS/grants/RPC
  auth+idempotency reviewed sound. Added `sb_import_daily_assignments(jsonb)` (idempotent historical
  reconciliation of the client ledger, invalid rows skipped) — critical so pre-migration assignments
  are not forgotten server-side. Frontend hooks added best-effort (assignment RPC on daily answer,
  ledger import on conclusive login) — fully swallowed when the migration is absent, C0 gate respected.
- **pgTAP suite expanded to 11 assertions** (duplicate-insert 23505, empty-id 22023, import
  idempotency, answer-without-assignment, per-user uniqueness scope) in
  `supabase/tests/daily_assignment_test.sql` — **NOT EXECUTED**: no Supabase CLI, Docker, or psql
  exists in this environment and no staging credentials are configured (checked: no
  supabase/docker/psql binaries, no SUPABASE_*/DATABASE_URL env vars, no supabase/config.toml,
  no access-token file, no .env). Server-side no-repeat, concurrency and multi-device behaviour
  therefore remain **BLOCKED/NOT VERIFIED**; local engine + second-tab stability are verified.
- Tests: core 33/33, tutor 1000/1000, C0 13/13, upgrade 16/16. SW v38.

## Current state (verified 2026-12-16)
- Branch/HEAD: `studybuddy-upgrade` @ `66f3c7a…` == remote `main` (deployed). Tracked tree clean;
  untracked historical audit folders preserved untouched.
- Live: https://visura-algo.github.io/studybuddy/ (ArrowStudy branding, SW `arrowstudy-v35`).

## Verified this pass
- Syntax: `node --check` on app/store/auth-pages/i18n/sw.js — pass.
- Tests: core **33/33** · tutor coverage **1000/1000** · cloud-read safety **13/13** · upgrade **11/11**.
- Browser journeys (local build, demo account, 0 console errors): auth gate → demo login;
  route sweep of 24 views (dashboard, hubs, curriculum, syllabus, libraries, planner, notes,
  revision, daily, mistakes, exams, focus, analytics, achievements, pet, settings — all render);
  task create → edit → delete (with tombstone recorded); note create → delete; topic checkbox
  tracking (completed count +1); flashcard flip + Good grade (SRS interval applied);
  AI Tutor offline answer contains expected content; theme switch applies; si/ta labels switch;
  history back/forward + `#papers` deep-link; persistence after reload; SW controller active with
  `arrowstudy-v35` cache; manifest loads (ArrowStudy); responsive 320px (mobile nav, no overflow)
  and 1024px (sidebar, no overflow); Community absent from DOM/nav (hard-disabled).

## Not verified / blockers
- **BLOCKED:** Community server mode — migration + pgTAP suite exist in repo but were never applied/run
  against any database (no test Supabase project available). Keep `COMMUNITY_ENABLED=false`.
- **NOT VERIFIED:** live Supabase sign-in/sign-up submissions (no real accounts created in tests);
  physical Android device; on-device si/ta visual QA; Lighthouse performance metrics (tool emitted
  A11y 98 / Best-Practices 100 / SEO 100 only); heading-order + label-name a11y findings (P2, pre-existing).
- **Known residuals:** cross-version deletion resurrection (pre-fix clients write no tombstones);
  no server version/CAS for sync races; local-only accounts use demo hashing when cloud is unavailable.

## Files changed in the release line (summary)
Rebrand + navigation + auth pages + academic personalisation + Paper Hub + (disabled) Community +
Library + C0 sync safety + R1–R3 remediation + final UX pass. See `git log 08b62c2..HEAD` and
`STUDYBUDDY_PROJECT/ARROWSTUDY_FINAL_REPORT.md` for the complete record.

---
_Historical status below (2026-12-09, StudyX era) preserved unchanged._



_Last updated: 2026-12-09 · Session 1 (autonomous build)_

## Verdict
A **functioning local-first StudyX website** is built, tested and documented.

**Owner scope update (2026-12-09, Session 2):** website first, then the owner explicitly
asked for real accounts — **cloud sign-up/log-in is now connected** (Supabase Auth + synced
per-user state, see DECISIONS D11). Native mobile apps and extension sync remain parked
for later. Local/demo mode is still the offline fallback.

## ✅ Complete & verified (web app, `studybuddy/` root)
- Local auth: sign-up / log in / log out / demo account with seeded data (`js/app.js`, `js/store.js`)
- Dashboard: due tasks, cards due, streak, open mistakes, log study session, weekly chart, exam countdowns
- Calendar & Tasks: month calendar with task dots, day filter, subject filter, priority, CRUD
- Syllabus Tracker: subjects (custom color) → units → topics, per-subject + overall progress
- AI Study Lab: notes CRUD/search/pin/tags + on-device text summariser + auto-flashcards from text
- AI Tutor: rule-based lessons (science, maths, grammar, study skills…) + search/summarise of the student's own notes
- Exam Centre: exam countdowns + MCQ quiz auto-generated from flashcards; wrong answers → Mistake Bank
- Mistake Bank: log/review/reopen mistakes (quiz-fed automatically)
- Revision Centre: SM-2-style spaced repetition (Again 10 min / Good / Easy), due queue, deck management
- Analytics: total hours, streak, last-7-days chart, minutes-by-subject, syllabus %, quiz history
- i18n: full UI in **English / Sinhala / Tamil** (`js/i18n.js`, fallback to EN)
- Themes: dark (default) / light, persisted (`styles.css` `[data-theme]`)
- Offline-first PWA: `manifest.webmanifest` + `sw.js` app-shell cache (needs http/https)
- Data safety: JSON export/import backup, reset, demo-data loader (Settings)
- Browser extension (MV3): Quick Capture popup → tasks/notes in extension storage (`extension/`)
- Backend schema: Supabase Postgres tables + RLS policies (`backend/schema.sql`)
- Daily Revision + XP + Pet (2026-12-10): exactly-3 daily questions from Completed topics only
  (validated bank `js/question-bank.js`), SRS stages 1/3/7/14/30d, idempotent XP ledger
  (+10/+7/+15, max 45/day), spec levels, 6 pets with lazy Three.js models + emoji fallback,
  cosmetic skills/outfits, 6 achievements, dashboard widgets (`js/store.js` engine, tests 22/22)

## 🧪 Test evidence (Session 1)
- `node tests/core.test.js` — **9/9 pass** (hashing, seed, SRS intervals, quiz integrity, text tools, tutor, import/export rejection)
- jsdom UI smoke test (harness kept outside repo): demo login → all 10 views render → flashcard flip+grade → tutor answer → full 3-question quiz persisted to analytics — **0 JS errors**
- `node --check` clean on `js/app.js`, `js/store.js`, `extension/popup.js`

## 🚧 Partial / scaffold (real code, not finished releases)
- Cloud sync: schema + UI fields ready; sync client **not wired** (needs owner's free Supabase URL + anon key)
- Native Android/iOS: PWA installable now; `mobile/capacitor.config.ts` ready — native builds not compiled (needs SDKs; iOS needs paid Apple account)
- Cloud AI: tutor is local today; plug-in point designed in `store.js` (`C.tutorAnswer`)
- Extension→app sync: captures stored locally in extension; needs cloud sync release for 1-click push
- XP authority (2026-12-10 audit round): signed-in XP is server-side in Postgres
  (`xp_balances`/`xp_ledger`, SECURITY DEFINER RPCs in `20261212_xp_daily.sql`, balances
  migrated from client history); demo/local accounts keep the pure local engine.
  Residual: topic completion still originates from synced syllabus state (read server-side
  from the DB), and offline answers sync on reconnect (pendingSync) rather than awarding locally

## Next unfinished task
1. **UI redesign DEPLOYED 2026-12-10** (StudyBuddy branding, liquid-glass Focus Centre, grouped nav,
   dashboard, onboarding, public homepage) — repo renamed to `studybuddy`, live at
   https://studybuddy-lk.netlify.app/ (homepage at `/`, student app at `/app.html`; GitHub Pages mirror).
   See `EXISTING_PROJECT_AUDIT.md` + `DESIGN.md`.
2. Website polish from owner feedback on the redesign screenshots (run it: `npm start` → http://localhost:8000)
3. _Deferred until owner re-opens:_ extension sync, Capacitor native builds

## How to run
`cd studybuddy && npm start` → http://localhost:8000 → "Explore demo account".
