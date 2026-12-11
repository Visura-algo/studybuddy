# StudyBuddy — Atlas Architecture Map (Phase Zero, read-only audit)

- **Audit snapshot:** repo HEAD `08b62c2` on `main`, working tree clean at audit start.
- **Method:** direct code/config inspection + gentle live probes (synthetic
  QA accounts, read-only). No source, schema, settings or deployment changes
  were made in this Phase Zero round.
- **Important context:** an earlier Atlas round already landed Cosmic-as-
  default + mobile theme switcher (`c595039`). This map describes the
  **current** system, not the pre-Atlas one. Labels: **VERIFIED** (seen in
  code or measured) · **REQUIRES ACCESS** (dashboard/credentials needed).

## Frontend

- Static SPA, no framework/bundler: `app.html` + `js/app.js` (221 KB) +
  `js/store.js` (117 KB, pure Node-testable logic) + `styles.css` (43 KB).
- Static data modules: curriculum catalogue (117 entries), official syllabus
  structures, question bank (68), quotes, syllabus/textbook metadata.
  Hosted PDFs under `assets/` (~45 MB total, served on demand, not precached).
- PDF.js vendored locally (`assets/pdfjs/`), lazy-loaded on first document open.
- **Cosmic Universe 2.0:** `js/cosmic.js` Canvas controller — one reusable,
  singleton-guarded background for the whole shell (also the default theme
  for new/no-preference accounts since `c595039`).
- Offline: `sw.js` (v32) precaches the shell; navigations and JS/CSS are
  network-first with cache fallback. State is localStorage-first per account.
- i18n: EN/SI/TA string tables (`js/i18n.js`), `localStorage` + synced settings.

## Backend (single Supabase project, Singapore)

- **Auth:** Supabase Auth — `signInWithPassword`, `signUp` (with full_name
  metadata), `resetPasswordForEmail`, `updateUser({password})` in `js/app.js`
  (lines 517–565). Public anon key in `js/config.js` (JWT role `anon`);
  RLS is the security boundary.
- **Postgres/PostgREST tables (VERIFIED in migrations + backend/schema.sql):**
  `profiles`, `study_state` (per-user JSON sync document), `xp_balances`,
  `xp_ledger`, `daily_challenges`, `daily_slots`, `daily_questions`,
  `syllabus_documents/chapters/topics/learning_outcomes`,
  `curriculum_change_logs`, `admin_roles`, `user_activity`, `ai_logs`,
  `admin_audit_log`, `bug_reports`; legacy normalized tables from
  `backend/schema.sql` (subjects, tasks, notes, flashcards, exams, mistakes,
  sessions, quiz_results) superseded by the `study_state` document model.
- **RPCs (SECURITY DEFINER):** `sb_my_xp`, `sb_get_daily_challenge`,
  `sb_submit_daily_answer`, `sb_claim_weekly_bonus`,
  `sb_claim_milestone_bonus`, `sb_submit_bug`, admin RPCs
  (`admin_stats`, `admin_set_status/role/delete_user`), helpers
  (`sb_require_user`, `is_admin_user`, `is_owner_user`, `user_suspended`,
  syllabus-verification helpers), `handle_new_user` trigger.
- **RLS (VERIFIED):** 35 policies in migrations (own-row policies using
  `auth.uid()` on XP/daily/state/bug tables; admin-gated reads/writes on
  admin tables; verified-doc-gated curriculum writes) + base-schema RLS in
  `backend/schema.sql`. Live isolation re-confirmed this audit (below).
- **Edge Function `tutor-ai`** (158 lines, Deno): JWT-verified caller,
  Groq key only from server env, 12 req/min/user DB-backed limit,
  25s upstream timeout, bounded retries + model fallback
  (`openai/gpt-oss-120b` default), `ai_logs` without prompt content.
  CORS `*` but every non-OPTIONS call requires a valid user JWT.
- **Not used:** Storage, Realtime, queues — confirmed absent from repo.

## Data & sync

- Sync unit = whole `study_state` JSON per user. Pushes are debounced with
  a pre-push version check; pulls merge per-collection
  (`mergeCloudStates`: official progress by timestamp, syllabus union, XP
  never decreases, pet/achievements union). Failed saves retry with visible UI status.
- XP is server-authoritative: grading + ledger + bonuses in RPC transactions
  with unique tx ids and row locks; offline answers queue and are graded on sync.
- Themes live in synced `settings` (follow the account); `sb_theme_pref`
  is the device pre-paint hint only.

## Android

- Capacitor 9.1.1 wrap (`mobile/`, package `com.studybuddy.app`, minSdk 26)
  of the identical web bundle staged by `scripts/prepare-www.js`
  (SHA-256 of `cosmic.js` verified identical web↔APK assets in `a6cdeb9` round).
- Native Java: `SbBridge` plugin, three genuine AppWidget providers
  (Tasks collection, Daily Revision, Cosmic Progress), WorkManager refresh,
  `MainActivity` lifecycle (Cosmic suspend/resume, Back→Dashboard, deep links).
- **Build status: NOT BUILT.** No JDK/SDK/emulator/device on the build
  machine (portable JDK zip downloaded; SDK install pending). No APK exists;
  signing key not yet created; download page button disabled by design.

## Deployment

- **GitHub Pages** (canonical, current): serves `/`, `/app.html`,
  `/download/`; `Cache-Control: max-age=600`, HSTS present (measured).
- **Netlify:** repo config present (`netlify.toml`: `/app` rewrite,
  `sw.js` no-store, HTML revalidate) but production still serves an older
  build — deploy credits paused on free plan (no billing action taken).
- **CI:** single GitHub Actions workflow `.github/workflows/uptime.yml`.
- **Git:** single branch `main`, HEAD `08b62c2`; `mobile/android` assets
  generated at build (`cap sync`), `mobile/www` git-ignored.

## External dependencies

Supabase (auth/DB/REST/Edge), Groq (server-side only), jsDelivr
(Supabase JS `@2`), unpkg (Lucide pinned `0.469.0`), Google Fonts,
vendored PDF.js, GitHub (repo/Pages/Releases), Netlify (stale secondary).

## Critical request paths

1. Load: `study_state` fetch + `sb_my_xp` + `sb_get_daily_challenge`.
2. Topic mark: local save → debounced whole-document upsert (merged).
3. Daily answer: `sb_submit_daily_answer` RPC (grade + XP atomically).
4. Tutor: Edge Function → Groq (timeout/retry) → built-in offline fallback.
5. Android widget tap → queued action consumed by web logic on next open.

## Single points of failure

1. One free-tier Supabase project (auth, DB, API, AI proxy) — plan ceilings unknown until dashboard metrics captured.
2. One host is current (Pages); Netlify lags behind → URL-dependent version skew.
3. Whole-document sync model (merge-protected, but structural ceiling).
4. No staging environment — every deploy is production.
5. No verified backup/restore (schema in git; data restore untested).
6. Single Groq secret in the Edge Function (tutor cloud path only).
