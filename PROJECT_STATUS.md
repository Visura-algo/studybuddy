# StudyX — Project Status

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
