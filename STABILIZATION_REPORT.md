# StudyBuddy — Stabilization Report (2026-12-10)

Scope: stabilization only (no new features). Code commit `a6d2be7` (+ this report).

## 1. Root cause — topic-progress synchronization failure

**Reproduced live (two origins, one cloud account):**
Session A (Netlify tab) marked *Functions* **Completed** and pushed. Session B (Pages tab,
loaded before A's mark) still showed Functions ☐ Not Started, then marked *Polynomials*
Completed and pushed its whole document. Cloud afterwards contained Polynomials ✓ and
Functions **gone** (verified via REST read of `study_state`). The already-reported
“9 became 8” was a separate display-counting confusion, also reproduced:
9 completed records (Limits topic + 8 subtopics) vs bar showing 8 leaf items — no data loss there.

**Exact failure point:** whole-document last-write-wins sync (`pushCloudState` upserted the
entire `state` JSON with no version check), plus hydration that always preferred the remote
copy over newer unsynced local edits, plus silent save failures (errors swallowed, no retry),
plus an 800 ms debounce with no flush on logout (a fast logout could drop the last change).
Whole-document sync was already the documented architecture; the correction keeps it but adds
conflict protection:

- **Pre-push version check:** before every cloud push the row's `updated_at` is compared with
  the version this session loaded (`baseSyncedAt`). If another session saved meanwhile, the
  two states are **merged per collection** (`mergeCloudStates` in `js/store.js`):
  official progress per item (newer `updatedAt` wins; timestamps are now full ISOs),
  personal syllabus topics unioned by id (later `lastStudied` wins), daily challenges unioned
  by date (answered slots preserved), revision history unioned by id, XP transactions unioned
  (total never decreases; server RPC total remains authoritative), pet by `updatedAt`,
  achievements unioned (earliest earned kept). Settings/profile stay with the current device.
- **Hydration merge:** login now merges local + cloud instead of blindly taking the cloud copy,
  so unsynced local edits survive a re-login.
- **Flush:** pending saves flush on logout, tab-hide, and page-hide.
- **Failed saves are visible:** status line shows “⚠ Cloud save failed — retrying…” with
  automatic retries (×3) and a toast if still failing; local progress is never discarded.

**Limits of the fix (honest):** the version check + merge protects sequential cross-device use
(the reported failure). Two sessions editing *simultaneously* in the same few seconds can still
race between check and upsert; per-record sync remains the eventual cure and was not introduced
here. Data already overwritten before this fix (e.g. the QA account's Functions mark) cannot be
recovered automatically.

**Post-fix verification (live):** deployed merge function tested in-browser
(local Functions ✓ + remote Polynomials ✓ → merged both ✓). Cross-device: Inequalities marked
Completed on Pages → appeared ☑ Completed on Netlify after cloud login (14 items / 3 topics),
with Functions still ☐ (the pre-fix loss, unchanged). All three states (Not Started default,
In Progress via 1 click, Completed via 2nd click) verified across reload and logout/login.

## 2. Profile-sync 403 — exact cause and fix
- Failing request: `POST /rest/v1/profiles?on_conflict=id` (syncProfile upsert) →
  `42501 permission denied … GRANT UPDATE …` from PostgREST.
- RLS policies on `profiles` were correct (own-row `auth.uid() = id` for USING + WITH CHECK,
  verified in `pg_policies`); the missing piece was the table-level **INSERT privilege** for
  `authenticated` (SELECT and PATCH already worked).
- The Supabase SQL Editor in this session runs transactions read-only (GRANT/DROP POLICY
  rejected with 25006; platform API token rejected with 403), so the grant migration
  (`20261214_profiles_grants.sql`, idempotent) is committed but **not yet applied** — flagged
  for the owner to apply when a write-capable SQL session is available.
- App-side fix (live now): profile rows are created by the signup trigger, so sync now
  **UPDATEs first** (own-row RLS still applies) and only inserts if the row is genuinely
  missing. Verified by REST: own PATCH 204 ✓, cross-user PATCH 200 with **0 rows** and the
  victim profile unchanged ✓. Live login console: **zero errors** after the fix.

## 3. Deployment consistency (inspected live)
| | GitHub Pages | Netlify |
|---|---|---|
| URL | visura-algo.github.io/studybuddy/ | studybuddy-lk.netlify.app/ (+/app rewrite) |
| Source | branch `main`, path `/` | git-linked `Visura-algo/studybuddy`, publish `.` (netlify.toml) |
| Production commit | **`a6d2be7` built** | **`9f0aed7` published; `3ac3466`/`23a161c`/`a6d2be7` skipped — credits exhausted, deploys paused until the Dec 28 cycle refresh (no purchase made)** |
| Service worker | v28 (network-first code, per-origin cache) | v26 on the published build |
| Data backend | shared Supabase (same accounts/state) | shared Supabase |

Earlier “5 core subjects” + local-only messaging: the auth screen's static text claimed
device-only storage until JS replaced it (fixed: static text now says accounts sync), and
returning visitors could be served stale JS by the cache-first service worker (fixed:
network-first code assets + `updateViaCache:'none'` + `sw.js` no-store; verified old tab
self-updated v25→v26 on reload). The “5 core subjects” stat is the five default subjects
shown to every new account — present in all builds, not a staleness indicator by itself.

## 4. Syllabus expansion verification (live, GitHub Pages)
- Library: **64 cards** (5 original + 59 generated). Filters verified (Accounting subject
  filter → EN hosted + SI external). Viewers verified: Accounting 53pp, Chemistry 77pp,
  Physics textbook 185pp rendered with zoom/page controls; Sinhala entries open the
  external-official panel.
- Checklists: official hierarchies render for manual (3) + generated (12) subjects;
  tri-state cycling, leaf-only progress %, persistence across reload + fresh login (§1).
- Coverage: **15 Verified · 29 Partially Verified · 73 Pending** of 117 — full table in
  `SYLLABUS_COVERAGE.md`. Older (2009/2012) and “For Comments” draft PDFs found during the
  harvest were deliberately **not** catalogued as current.

## 5. Security verification
- Cross-account: profile PATCH other-user = 0 rows; ledger read for other user = empty;
  direct ledger insert rejected (403); anon RPC rejected. XP remains server-authoritative
  (RPC suite from the previous round: fake client balance ignored, duplicates blocked).
- No service-role key in frontend (anon key only, RLS-enforced); topic writes go through the
  owner's own `study_state` row only.

## 6. Regression results (actual executions)
- Core unit tests **28/28** on the deployed commit (incl. new merge-conflict tests).
- Tutor coverage **1000/1000** (run on `9f0aed7`; untouched code paths since).
- Live browser (production): 19 sidebar items present; login/logout; Hub O/L(53)/A/L(64)
  cards; Core(11)/Common(2) filters; Daily server challenge; Pet 3D (canvas renders,
  persists single-session; multi-tab whole-document clobber is the documented limitation in §1);
  Achievements page; light/dark themes; console clean on login/Pages flows (one pre-existing
  profiles 403 is now fixed — zero new console errors in final checks).
- Mobile: **emulation/audit only** — 912px viewport overflow found in Hub grids and fixed
  (re-measured clean); touch targets (options 44px, tri-state 36px); pet canvas sized
  responsively. **No physical-device test was performed** (no device/viewport tool available).

## 7. Files changed (this round)
`js/store.js` (merge + ISO timestamps), `js/app.js` (pre-push merge check, hydration merge,
flush/retry reporting, update-first profile sync, pet timestamps), `sw.js` (v28),
`tests/core.test.js` (+merge test), `supabase/migrations/20261214_profiles_grants.sql` (committed, **not yet applied** — see §2), this report. No schema/data migrations were applied to student data; no accounts or progress were reset.

## 8. Deployment status (exact)
- **GitHub Pages: `a6d2be7` — built and live** (primary, current).
- **Netlify: `9f0aed7` — outdated by design of the credit pause**; will auto-deploy `main`
  after the Dec 28 credit refresh (or on upgrade). Until then, do not describe Netlify as updated.
- Remaining limitations: concurrent-edit race window in whole-document sync (§1), GRANT
  migration pending a write-capable SQL session (§2), hierarchy extraction pending for most
  subjects (§4), no physical-mobile test (§6), disposable QA accounts remain in Supabase.
