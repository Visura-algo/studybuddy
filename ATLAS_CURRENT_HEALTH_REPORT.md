# Atlas Current Health Report (Phase Zero, read-only)

Labels: **VERIFIED** (code) · **MEASURED** (this audit, live probes
11 Dec 2026, synthetic QA accounts, read-only) · **UNKNOWN** ·
**REQUIRES ACCESS** (Supabase dashboard / PG credentials / owner consoles).
No capacity numbers are estimated in this report — only measured values.

## Hosting — MEASURED

| Surface | Status | Latency (this probe) | Notes |
|---|---|---|---|
| Pages `/` | 200 | 958 ms | 27,160 B, `max-age=600`, HSTS ✅, no CSP/XCTO/Referrer/Permissions headers |
| Pages `/app.html` | 200 | 423 ms | 12,053 B |
| Pages `/download/` | 200 | 425 ms | 10,387 B |
| Netlify | older build served | — | deploys credit-paused; version skew vs Pages (see findings) |

## API smoke journey — MEASURED (1 sequential user)

| Step | Status | Latency |
|---|---|---|
| Sign in A (cold) | 200 | 1,039 ms |
| Sign in B (warm-ish) | 200 | 267 ms |
| Read own `study_state` | 200, 1 row | 545 ms |
| `sb_my_xp` RPC | 200 | 215 ms |
| B reads A's `study_state` | 200, **0 rows** (isolation ✅) | 209 ms |
| Profiles count (own scope) | 200, scope = own row only | 198 ms |
| Anon `sb_my_xp` | 400 rejected | — |
| Tutor function, no auth | 401 `UNAUTHORIZED_NO_AUTH_HEADER` | — |
| PostgREST OpenAPI (anon) | 401 (spec not public) | 413 ms |

Earlier same-day probe: sign-ins 195–449 ms, reads 164–250 ms. Range across
probes is reported, not cherry-picked. Errors: 0. Writes performed: none
beyond authentication sessions on synthetic QA accounts.

## Authentication — VERIFIED + MEASURED

- Flows in code: sign-in, sign-up (full_name metadata), password reset
  email (redirect-based), password update — `js/app.js` lines 517–565.
- Session/token refresh/expiry: delegated to Supabase JS client defaults.
- Account counts, MAU, auth error rates, email-confirmation and reset
  rates, configured auth rate limits: **REQUIRES ACCESS** (dashboard).
  Last recorded snapshot (stale): MAU 27 in `BETA_READINESS.md`.

## Database — VERIFIED schema; metrics REQUIRE ACCESS

- Tables/RPCs/policies/indexes inventoried in ATLAS_ARCHITECTURE_MAP.md
  and ATLAS_DATABASE_STABILIZATION.md (prior round, unchanged this round).
- DB size, compute %, active/idle connections, pool behaviour, slow
  queries, lock contention, long transactions, index-usage stats:
  **REQUIRES ACCESS** (no direct PG credentials in this environment;
  nothing was changed to obtain them).
- Clients never connect to Postgres directly (PostgREST/Edge only) — VERIFIED.

## Edge Functions / AI — VERIFIED (code)

- `tutor-ai`: JWT required (401 otherwise — measured), Groq key server-side
  only, 12 req/min/user, 25s timeout, bounded retry/model fallback,
  `ai_logs` without prompt content. Live upstream latency/quota/error
  rates: **UNKNOWN** (needs costed AI probes — not run destructively).

## Frontend weight — MEASURED (local inventory)

`js/` 0.53 MB unminified total (app.js 221 KB, store.js 117 KB),
`styles.css` 43 KB; PDF.js lazy-loaded; service worker network-first.

## Capacity — MEASURED ONLY

- This audit: 1-user sequential smoke, 0 errors (above).
- Previously measured (PERFORMANCE_AUDIT.md, not re-run): 20 concurrent
  synthetic students, 0 errors, API p95 ≤339 ms steady-state.
- **Comfortable capacity beyond 20 concurrent: UNKNOWN.** No extrapolation
  is made in Phase Zero. Progressive load requires staging (see findings).
