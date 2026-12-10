# StudyBuddy — Performance, Load, Security & Reliability Audit (2026-12-10)

Method constraints (honored): no aggressive load testing on production, no billing changes,
synthetic accounts only, no real-student data touched. No staging Supabase project exists and
none was created (project-creation quota + write-capable SQL session unavailable here), so
load was applied gently to the production Supabase REST/RPC surface with disposable accounts,
which the spec permits as the fallback. k6/wrk are not installed in this environment; a Python
stdlib harness with barrier-synchronized threads was used instead. Browser/device testing used
the one available Chromium (window 912×718) plus CSS-breakpoint audit — **not** physical devices,
and Firefox/Edge/Safari were **not tested**.

## Measured: concurrent synthetic students (API-level flows)
Pool: 20 synthetic accounts (8 pre-existing QA + 12 created for this audit, password test2334-equivalent `test1234`).
Each virtual student: fetch own state → topic-progress upsert (whole-doc, as the app does) →
`sb_get_daily_challenge` → answer one question correctly via `sb_submit_daily_answer` →
`sb_my_xp`. Stagger 0–0.6 s between users; recovery pause between stages.

| Stage | Duration | Req/s | Errors | state_fetch p95 | topic_save p95 | daily_generate p95 | daily_answer p95 | xp_fetch p95 |
|---|---|---|---|---|---|---|---|---|
| 5 concurrent | 1.4 s | 16.0 | 0/23 | 311 ms | 207 ms | 147 ms | 148 ms | 146 ms |
| 10 concurrent | 2.2 s | 19.7 | 0/43 | 138 ms | 133 ms | 1107 ms* | 136 ms | 367 ms |
| 20 concurrent | 1.1 s | 70.9 | 0/80 | 244 ms | 339 ms | 166 ms | (already answered in earlier stages) | 197 ms |

\* one cold challenge-generation outlier at stage 10 (first generation for several accounts); median stayed 116 ms.

Static hosting (median of 3, this network): Pages home 801 ms / `app.js` (212 KB) 562 ms;
Netlify home 645 ms / `app.js` (209 KB) 708 ms. PDFs are served from the host CDNs, not Supabase.

**Targets check:** API p95 < 2 s ✓ (all ops ≤367 ms steady-state), topic-save p95 < 3 s ✓,
failure rate 0% ✓ (<1%), no lost confirmed updates in sequential cross-device tests ✓,
no cross-account leakage ✓ (§Security).

## Capacity determination (not invented)
- **Highest tested concurrency meeting all targets: 20 simultaneous API-level students** (80 requests in 1.1 s, 0 errors).
- **First failing level: none observed up to 20.** The test did not escalate further, per instructions.
- Plan ceilings that bind before database compute (Supabase FREE org, NANO instance, measured via dashboard):
  egress **0 / 5 GB**, DB **29 / 500 MB**, MAU **27 / 50,000**, storage **0 / 1 GB**.
  Egress is the realistic first ceiling: a session fetches its full state (~tens of KB) on login and on
  conflict-checks; even at a pessimistic ~1–2 MB/student/month of API egress, 5 GB supports roughly
  **2,500–5,000 regularly active students/month** before upgrade — an estimate, not a measured limit.
  Auth sign-ups: 12 accounts were created in ~12 s with no rate-limit rejection observed.
- Netlify constraint is unrelated to user capacity: free-plan **deploy credits** (20 deploys/month)
  are exhausted until Dec 28; serving itself is unaffected.

## Synchronization & concurrency findings
- Cross-account isolation verified live (other user's ledger read = empty; direct insert = 403;
  cross-user profile PATCH = 0 rows, victim unchanged).
- Same-topic concurrent answers via RPC: server-side slot lock + unique ledger tx → exactly one award.
- Two sessions of the *same* account: pre-fix whole-document overwrite reproduced and fixed
  (version-checked merge — see STABILIZATION_REPORT.md). Remaining race: simultaneous saves within
  the check→upsert window can still collide; sequential cross-device use is protected.
- Failed saves: visible status + automatic retry (implemented); offline answers in cloud mode are
  recorded locally as pending and confirmed on reconnect (tested via logout/login persistence).

## Security audit (synthetic accounts only)
- XP: server-authoritative RPCs only; client-submitted balances ignored (fake 9999 test → server total used).
- RLS: own-row policies verified by direct REST probes (read/write other-user = empty/0 rows/403).
- Secrets: frontend ships only the anon key; no service-role credential anywhere in the repo
  (grep: only a warning comment in `js/config.js`).
- XSS: all user-content rendering goes through `esc()` (464 call sites vs 16 innerHTML sinks, all
  templated with escaped values); no unescaped interpolation found in the audited templates.
- Dependencies (CDN): supabase-js v2 (pinned major), Three.js 0.158.0 (pinned, lazy), Google Fonts,
  Lucide via **unpinned `@latest`** — supply-chain risk noted; pinning a version is recommended
  (not changed in this audit-only pass).
- CSRF: state-changing calls are Bearer-token API calls (no cookie auth) — not CSRF-able by design.

## Reliability / feature regression (live, this audit)
19/19 nav items present; login/logout + cloud restore ✓; Hub O/L(53)/A/L(64) ✓; checklists ✓;
Syllabus Library (64 cards, filters, PDF.js viewer incl. zoom/page-jump) ✓; Textbook Library
(6 books, viewer) ✓; Daily Revision server grading ✓; Pet 3D canvas ✓ (persists single-session);
Achievements ✓; themes ✓; console clean on the final build (the one defect found — pet loop after
logout — is fixed and re-verified silent). Core tests **28/28**, tutor coverage **1000/1000**
(pre-expansion paths; expansion covered by the 28-test suite + live checks).

## Not tested (explicit)
Physical Android/iOS devices; Firefox/Edge/Safari; true <430px phone viewport (no viewport tool);
20+ real concurrent *browsers* (API-level simulation only); staging isolation; slow-network/throttled
profiles; Supabase outage simulation. Continuous production monitoring (uptime/latency alerts) is
not configured — recommended before public launch alongside pinning Lucide and watching egress.

## Infrastructure recommendations before public launch
1. Pin CDN dependency versions (esp. Lucide `@latest`).
2. Watch Supabase egress (5 GB free) — the first ceiling; consider per-record sync or Pro tier (~$25) when MAU grows.
3. Batch deploys to preserve Netlify's 20/month free deploy credits.
4. Create a staging Supabase project + uptime/latency monitoring when public launch approaches.
