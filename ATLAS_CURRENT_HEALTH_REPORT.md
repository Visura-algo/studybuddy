# Atlas Current Health Report (Phase Three)

Labels: **VERIFIED** (in code) · **MEASURED** (this round, live) ·
**ESTIMATED** (reasoned from measurements) · **UNKNOWN** ·
**REQUIRES ACCESS** (Supabase dashboard/PG metrics not available here).
No metric below was invented; missing ones are labelled, not filled.

## Hosting & network — MEASURED (11 Dec 2026 probe)

| Surface | Result |
|---|---|
| GitHub Pages `/` | 200, 843ms first-byte-ish fetch, 27,160 B, `Cache-Control: max-age=600`, HSTS present |
| GitHub Pages `/app.html` | 200, 382ms, 11,560 B |
| GitHub Pages `/download/` | 200, 360ms, 10,387 B |
| Security headers on Pages | HSTS ✅ · CSP ❌ · X-Content-Type-Options ❌ · Referrer-Policy ❌ · Permissions-Policy ❌ (Pages offers no custom-header control — see security audit) |
| Netlify | Older build still served; deploys credit-paused (billing unchanged by us). Its `netlify.toml` can carry headers once deploys resume |

## API smoke journey — MEASURED (1 sequential user, synthetic QA account)

| Step | Status | Latency |
|---|---|---|
| Sign in A | 200 | 449 ms |
| Sign in B | 200 | 195 ms |
| Read own `study_state` | 200 (1 row) | 250 ms |
| `sb_my_xp` RPC | 200 (total 87 + ledger) | 172 ms |
| B reads A's `study_state` | 200, **0 rows** (RLS isolation holds) | 164 ms |
| Profiles count (own scope) | 200, scope = 1 (own row only) | 163 ms |
| Anon `sb_my_xp` | 400 rejected | 140 ms |
| Tutor function GET (no auth) | 401 `UNAUTHORIZED_NO_AUTH_HEADER` | 143 ms |
| PostgREST OpenAPI (anon, apikey only) | 401 — spec not anonymously exposed | 339 ms |

Full progressive load results: ATLAS_LOAD_TEST_REPORT.md.

## Database — VERIFIED from repo; metrics REQUIRES ACCESS

- Engine: Supabase Postgres (single project, Singapore, free plan at last
  recorded snapshot: DB 29/500 MB, MAU 27 — from `BETA_READINESS.md`,
  **previously recorded, not re-measured this round**).
- Tables/RPCs/indexes: see ATLAS_DATABASE_STABILIZATION.md (code-verified).
- Database size, compute %, active/idle connections, pool saturation, CPU/
  memory, slow-query log, lock contention, long transactions:
  **REQUIRES ACCESS** (dashboard/PG stats; no direct PG credentials in this
  environment, and no production changes were made to obtain them).
- Connection behaviour: the web app talks only via PostgREST/Edge Functions
  (pooled by Supabase); there are no direct PG connections from clients —
  **VERIFIED** in code.

## Authentication — VERIFIED (code) + MEASURED (smoke)

- Email/password + password-reset flows exist (`app.html` auth screens,
  Supabase Auth backend); sign-in measured at 195–449ms above.
- Registered accounts / MAU / sign-in error rates / confirmation rates:
  **REQUIRES ACCESS** (last recorded snapshot: MAU 27 — stale, labelled).
- Session handling: Supabase JS client in browser/WebView; refresh handled
  by the client library. Token storage on Android WebView is app-private
  (`allowBackup=false`).

## AI / Edge Functions — VERIFIED (code)

- `tutor-ai`: auth-gated, per-user 12 req/min rate limit (DB-backed),
  25s upstream timeout (AbortController), bounded retries with model
  fallback, request logging to `ai_logs` (no prompt content logged).
- Upstream (Groq) latency, quota consumption, error rates:
  **UNKNOWN** (would need AI-cost testing with explicit budget — not run
  destructively against production in this round).

## Frontend weight — MEASURED (local)

- `js/` total 0.53 MB unminified (app.js 221 KB, store.js 117 KB,
  styles.css 43 KB). No framework runtime. PDF.js lazy-loads on first
  document open. Service worker network-first for JS/CSS.
- Full analysis: ATLAS_OPTIMIZATION_REPORT.md.

## Summary

Healthy at current (beta) scale by every measurement taken: auth, reads and
XP RPC all ≤450ms cold / ≤250ms warm in smoke, isolation intact, no
anon-access leaks found. The unknowns cluster exactly where expected —
no staging project and no dashboard/PG access in this environment — and
are listed per-item above rather than estimated as fact.
