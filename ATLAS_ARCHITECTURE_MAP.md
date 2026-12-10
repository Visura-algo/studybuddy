# StudyBuddy — Atlas Architecture Map (Phase Zero)

Read-only discovery against the live repo at commit `c595039` (main).
Labels: **VERIFIED** = read in code / measured this round · **UNKNOWN** =
needs access we don't have here. Old reports were treated as claims to
re-check, not facts.

## Frontend architecture

- Static single-page app, no framework, no bundler: `app.html` + `js/app.js`
  (221 KB, ~3,000 lines) renders all views into `#viewRoot`; `js/store.js`
  (117 KB) holds all pure, Node-testable domain logic (state, SRS, XP
  engine, merge, quotes, pet, achievements, widget snapshot builder).
  **VERIFIED** by inventory + `node --check`.
- Data modules are static JS: curriculum catalogue (117 entries), official
  syllabus structures (manual + generated), question bank (68 validated),
  quotes library, syllabus/textbook metadata. PDFs are hosted files under
  `assets/` (syllabus ≈10.7 MB, textbooks ≈30.4 MB) and opened with a
  lazy-loaded local PDF.js (`assets/pdfjs/`, loaded on first open only).
- **Cosmic Universe 2.0:** `js/cosmic.js` (25 KB) — one Canvas controller
  for the whole shell (stars/nebulae/planets/asteroids/meteors/black-hole),
  singleton-guarded, theme-gated, Android-lifecycle-aware.
- Offline: service worker (`sw.js` v32) network-first for HTML/JS/CSS with
  cached fallback; localStorage-first state per account.

## Backend architecture (Supabase, single project)

- **Auth:** Supabase Auth (email/password, password reset). Sessions in the
  browser/WebView; anon key public-by-design, RLS is the boundary.
- **REST/RPC (PostgREST):** `profiles`, `study_state` (per-user JSON
  document — the sync unit), `xp_balances`/`xp_ledger` (server-authoritative
  XP), `daily_challenges`/`daily_slots`/`daily_questions`,
  `syllabus_documents` (+chapters/topics/outcomes), `admin_roles`,
  `user_activity`, `ai_logs`, `admin_audit_log`, `bug_reports`.
  RPCs: `sb_my_xp`, `sb_get_daily_challenge`, `sb_submit_daily_answer`,
  `sb_claim_weekly_bonus`, `sb_claim_milestone_bonus`, `sb_submit_bug`,
  admin RPCs (`admin_stats/set_status/set_role/delete_user`), all
  `SECURITY DEFINER` with row locks + unique tx ids (migrations
  `20261210`–`20261215`).
- **Edge Function:** `tutor-ai` (158 lines TS) — the only place the Groq key
  exists (server secret). Per-user 12 req/min DB-backed rate limit, 25s
  fetch timeout, bounded retries/model fallback, `ai_logs` audit logging.
- **Not present:** Supabase Storage (not used — PDFs are static files),
  Realtime (not used), queues/cron. **VERIFIED** by repo inventory.

## Authentication & sync flows

- Sign-in → profile status check (suspended?) → fetch `study_state` →
  `mergeCloudStates(local, remote)` (per-collection merge, never
  last-write-wins for topics/XP/pet) → save locally → debounced cloud push
  with pre-push version check + visible retry status.
- XP: server RPCs only (daily answers graded server-side; weekly/milestone
  claims server-validated). Offline answers queue locally and sync later;
  no XP is ever awarded client-side in cloud mode.
- Themes: `settings.theme` lives inside the synced account state (so it
  follows the account across devices) with `sb_theme_pref` as the local
  pre-paint hint. Atlas default: new/no-preference accounts get Cosmic,
  explicit choices are never overwritten (commit `c595039`).

## Android architecture

- Capacitor 9 wrap of the identical web bundle (`mobile/`, staged by
  `scripts/prepare-www.js`, SHA-256-verified identical `cosmic.js`).
  Package `com.studybuddy.app`, minSdk 26. Native Java layer: `SbBridge`
  plugin (widget snapshots — display data only, never tokens/answers),
  three genuine `AppWidgetProvider`s (Tasks collection widget, Daily
  Revision status, Cosmic Progress), WorkManager refresh + at-most-daily
  gentle reminder, MainActivity lifecycle suspend/resume for Cosmic,
  Android-Back→Dashboard dispatcher, deep links `studybuddy://app/<route>`.
- **Not yet built:** no JDK/SDK on the build machine (see
  ANDROID_DEBUG_BUILD_REPORT.md). No Play Store artifacts by design.

## External dependencies

| Dependency | Role | Pinning |
|---|---|---|
| Supabase (Auth/Postgres/PostgREST/Edge Functions) | backend | hosted, single project (Singapore) |
| Groq API (via Edge Function) | cloud AI tutor | server secret only |
| jsDelivr | Supabase JS client CDN | `@2` major pin |
| unpkg | Lucide icons | pinned `0.469.0` |
| Google Fonts | Inter + Noto Sinhala | stylesheet link |
| pdf.js | local PDF viewer | vendored in `assets/pdfjs/` |
| GitHub Pages / Netlify | static hosting | Pages canonical + current; Netlify paused (credits) |

## Critical request paths

1. App load → `sb_my_xp` + `sb_get_daily_challenge` + `study_state` fetch
   (dashboard/Hub/Daily all depend on these three).
2. Topic mark → local save → debounced `study_state` upsert (whole-document
   JSON; merge protects concurrent devices).
3. Daily answer → `sb_submit_daily_answer` RPC (grading + XP in one tx).
4. Tutor chat → Edge Function → Groq (25s timeout, bounded retry) →
   built-in offline tutor fallback.
5. Android widget tap → queued toggle/route consumed by web logic on open.

## Single points of failure

- **One Supabase project** (free tier): DB size 500 MB, egress and MAU caps
  are the scaling ceilings (see ATLAS_CAPACITY_PLAN.md). No staging project.
- **Whole-document sync:** `study_state` JSON conflicts are merged, but a
  corrupted document or a buggy merge would affect one user's whole state.
- **GitHub Pages** is the only up-to-date host while Netlify deploys are
  credit-paused; Pages is reliable but offers no custom security headers.
- **Groq key** lives in one Edge Function secret; tutor cloud AI dies with
  it (built-in tutor unaffected).
- **No verified backups/restore test yet** (see disaster-recovery report).
- **No JDK/SDK** on the dev machine → Android build blocked (in progress).
