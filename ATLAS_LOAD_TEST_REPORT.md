# Atlas Load Test Report (Phase Six)

**Rule honoured throughout:** no destructive or above-smoke testing against
production. Staging infrastructure does not exist yet, so progressive load
(25→10,000 VU) was **not** executed — the harness is built and guarded, and
only smoke-level evidence exists. Nothing below is extrapolated as fact.

## Harness (created this round)

`tests/load/studybuddy-journey.js` (k6):

- Realistic per-VU journey with think-time: sign in → read own
  `study_state` → `sb_my_xp` → read profile → sleep. (Write-path and AI
  variants are documented in the script header; AI is excluded from load
  runs by default because of per-request cost.)
- **Production guard:** refuses to run against the production Supabase URL
  unless `ALLOW_PROD_SMOKE=1` **and** `VUS ≤ 5`. Thresholds encode the
  Atlas pass criteria (signin p95 <800ms, reads p95 <500ms, failure rate
  <1%) for when it runs on staging.
- k6 is **not installed** in this environment, so the script itself was not
  executed; an equivalent sequential smoke was run with Python instead
  (below) — labelled as such, not dressed up as k6 output.

## Smoke results — MEASURED this round (1 sequential user, production, synthetic QA accounts)

| Step | Status | Latency |
|---|---|---|
| Sign in | 200 | 195–449 ms |
| `study_state` read (own) | 200 | 250 ms |
| `sb_my_xp` | 200 | 172 ms |
| Profile read | 200 | 163 ms |
| Cross-user read attempt | 200, 0 rows (correct) | 164 ms |

Errors: 0. Data-integrity failures: 0. Duplicate XP: 0 (read-only journey;
no writes performed).

## Previously measured (cite, not re-run)

`PERFORMANCE_AUDIT.md`: 5/10/20 concurrent synthetic students, **0 errors**,
API p95 ≤339ms steady-state (one 1.1s cold outlier). That remains the
highest concurrency actually exercised.

## Capacity answers (honest)

- **Comfortable capacity:** ≥20 concurrent synthetic users (previously
  measured). Anything above is **UNKNOWN** until staging load runs.
- **Maximum tested capacity:** 20 concurrent (previous audit).
- **Breaking point:** UNKNOWN — never approached, deliberately.
- The Atlas target ladder (50/100/250/500/1,000/2,500/5,000/10,000) is a
  *test plan*, not a capability claim. Each rung requires the previous to
  pass plus headroom checks (DB connections, CPU, egress) that need
  dashboard access.

## Runbook for the next level (owner/staging)

1. Create a staging Supabase project (free tier is enough for smoke→100 VU).
2. Apply migrations `20261210`–`20261215` (+ base schema), create synthetic
   test accounts with distinct data.
3. Install k6; run `tests/load/studybuddy-journey.js` with
   `BASE_URL=<staging>`, VUS=25 → 50 → 100, watching pg_stat + egress.
4. Only then consider a *tiny* production smoke at 5 VU with approval.

## Pass criteria status

| Criterion | Smoke (1 VU) | 25+ VU |
|---|---|---|
| p95 < 500ms reads | ✅ (≤250ms) | UNKNOWN — staging required |
| p99 < 1,000ms | ✅ (max 449ms sign-in cold) | UNKNOWN |
| App-owned 5xx < 0.5% | ✅ 0% | UNKNOWN |
| Integrity / isolation failures | ✅ 0 | UNKNOWN |
