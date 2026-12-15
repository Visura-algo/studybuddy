# ArrowStudy — Scalability, Performance, Reliability & Security Engineering Report (2026-12-16)

Baseline: `main` @ `7f180b1` (live). Work branch: `feat/scalability-hardening`. **Not deployed** — awaiting explicit approval (per mission Phase 14).

## A. Architecture (as inspected)
Static SPA on GitHub Pages (legacy branch deploy, no build step): `app.html` shell + deferred-end
classic scripts (`app.js` ~265 KB, `store.js` ~128 KB, data modules, Supabase JS + Lucide via CDN).
State: one JSON document per user (`study_state`), localStorage-first, debounced (800 ms) whole-doc
upserts with C0 tri-state read gate, single-flight pushes, per-collection merge + tombstones.
Server RPCs (20261212/13) own XP/daily grading. SW `arrowstudy-v*` network-first JS/CSS + navigations,
cache-first images. No realtime subscriptions found. No CI beyond Netlify PR preview hooks + uptime ping.

## B. Implemented improvements (measured problem → smallest fix)
1. **Sync write amplification** — every render-adjacent `save()` scheduled a whole-document upload
   (fetch `updated_at` + upsert). Fix: content-signature skip in `doPushCloudState` (length+djb2 of the
   sanitized payload, `lastSyncedAt` excluded): unchanged state ⇒ zero network. Real changes still run
   the full conflict-check/merge path. Account-session reset prevents cross-account skips.
2. **Duplicate daily RPCs** — `loadServerDaily()` fired on dashboard/daily renders and answer flows.
   Fix: in-flight promise sharing + 5 s TTL cache; answer flow forces refresh where freshness matters.
3. **Parser-blocking scripts** — added `defer` to all end-of-body scripts in app/login/register
   (document order preserved; browser-verified boot, demo login, daily answer, FAB, SW all work).
4. **Auth-screen waste** — removed 169 KB `welcome-desk.jpg` preload (previous mission).
No architectural replacement, no new dependencies, no schema changes. Tombstones/C0/RLS untouched.

## C. Test evidence
- Unit: core 33/33 · tutor 1000/1000 · cloud-read safety 13/13 · upgrade 16/16 · syntax (`node --check` ×5) — all executed 2026-12-16 on this branch.
- Browser (local build): boot with deferred scripts, demo login, daily answer → auto-flashcard,
  FAB present, SW controller active, 0 console errors.
- Lighthouse (local, previous mission): Accessibility 98 · Best Practices 100 · SEO 100; no Performance category emitted by the tooling.

## D. Load-test results (LOCAL static server only — not production, not Supabase)
Custom Node harness: each VU fetches `/app.html` + styles + 4 JS assets + manifest (6 requests)
from a local single-threaded `python -m http.server`:

| Concurrent users | Duration | Requests/sec | p95 | p99 | Error rate | Result |
|---:|---:|---:|---:|---:|---:|---|
| 25 | 0.91s | 165.6 | 630ms | 886ms | 0% | PASS (local server) |
| 100 | 0.77s | 778.2 | 764ms | 768ms | 78% of VU journeys failed | FAIL (local dev server saturated) |

Interpretation: the 100-VU failure is the single-threaded **local Python server**, not ArrowStudy or
Supabase. No load was applied to production (prohibited without a staging environment), so these
numbers must not be read as production capacity.

## E. Verified capacity
- Highest sustained concurrent users **verified**: 25 (local static assets only).
- 1,000-user target: **NOT VERIFIED**. No staging Supabase project exists in this environment
  (no CLI/Docker/psql/credentials — re-verified), plan limits (compute, connection pooler, API/auth
  rate limits, egress) are therefore **[UNVERIFIED]** and are the first expected bottleneck: the
  free-tier/PostgREST path plus whole-document `study_state` payloads that grow with assignments,
  history and cards. Frontend static delivery (Pages CDN) is not the constraint.
- Duplicate revision assignments: locally guaranteed impossible (ledger+exclusion, 6-day unit proof);
  server-side guarantee exists only once migration `20261217` is applied to a test project and its
  11 pgTAP assertions pass — still pending.
- Cross-user leakage: 0 found by code review (RLS own-row everywhere in repo migrations); live
  isolation probes **[NOT VERIFIED]** (no test project).

## F. Remaining risks
Supabase plan limits unknown · whole-doc sync payload growth (hash-skip mitigates redundant pushes,
not payload size) · check-then-act race needs server version/CAS · pgTAP unexecuted · Community
disabled until RLS verified + moderator named · no monitoring/alerting beyond uptime ping ·
CDN scripts without SRI · heading-order/label-name a11y P2s.

## G. Release decision
**READY AFTER SPECIFIC ACTIONS** — the scalability branch is safe to merge after review (all suites
green, behaviour-preserving), but (1) do not claim 1,000-user capacity, and (2) before any public
scale push: provision a staging Supabase project, apply `20261217` there, run pgTAP + realistic
load stages (25→1000 VU against staging only), confirm Supabase plan limits fit the measured
workload, and only then consider production migration + deploy under separate approvals.
