# Atlas Security Audit (Phase Five)

Baseline: OWASP Top 10 + OWASP API Security. Evidence from code review and
gentle live probes this round (synthetic QA accounts only; no exploit
details beyond what's needed to remediate). Previous deep probes
(200-check run) are cited where re-verified this round.

## Findings

### S1 — Missing browser security headers on GitHub Pages — Severity: Low/Medium · Status: OPEN (hosting-handled)
- **Evidence:** live probes of `/`, `/app.html`, `/download/` return HSTS
  but no CSP, X-Content-Type-Options, Referrer-Policy or Permissions-Policy
  (measured this round).
- **Impact:** weaker defence-in-depth (no CSP backstop if an XSS slipped
  through; MIME-sniffing/referrer leakage minor for this app).
- **Why not fixed in code:** GitHub Pages cannot set response headers.
  Options: (a) Netlify `_headers`/`netlify.toml` once deploys resume —
  draft tested there first; (b) `<meta http-equiv="Content-Security-Policy">`
  — needs careful allow-listing (inline scripts, Google Fonts, Supabase,
  jsDelivr, unpkg) and a full regression pass. **Recommendation:** do (a)
  at Netlify reactivation; consider (b) only with a dedicated test round.
- **Regression test:** header probe script (Atlas probe) re-run after change.

### S2 — CDN supply-chain scripts — Severity: Low · Status: MITIGATED (partly)
- Supabase JS from jsDelivr (`@2` major float), Lucide pinned `0.469.0`,
  Google Fonts CSS. A compromised CDN could inject script into the app
  origin. Pinning is done for Lucide; Supabase client could be vendored
  locally (as PDF.js already is) — **recommendation** for a future round,
  not changed now (regression risk > benefit at beta scale). No SRI hashes
  currently (CDN files change; vendoring removes the need).

### S3 — RLS / authorization isolation — Severity: Critical class · Status: PASS (re-verified)
- This round: user B reading user A's `study_state` returned **0 rows**;
  profiles count probe scoped to own row; anon `sb_my_xp` rejected (400);
  tutor function rejects unauthenticated calls (401). Earlier rounds
  verified ledger forgery, cross-user profile PATCH, unknown-subject and
  invalid-choice RPC rejection — all blocked by RLS + RPC validation.
- No frontend-only filtering is relied upon for isolation.

### S4 — Secrets handling — Severity: Critical class · Status: PASS
- Repo scan this round: the only key material present is the public Supabase
  **anon** key (JWT `role: anon`, by design). No service-role key, no Groq
  key (`gsk_…`) anywhere in repo files, docs, or the Android project.
  Groq key exists only as the Edge Function secret (never seen by agents).
  Android signing material is git-ignored (`*.jks` etc.).

### S5 — XSS surface — Severity: High class · Status: PASS (code review)
- `js/app.js` escapes user content through `esc()` at 466 call sites vs 16
  `innerHTML` assignment points (view templates). No `eval`/`new Function`
  on user data found in the reviewed paths. Residual: templates are
  hand-built strings — any future unescaped interpolation is the main XSS
  risk; keep the esc-everything convention in review.

### S6 — Abuse / rate limiting — Severity: Medium · Status: PARTIAL
- AI Tutor: per-user 12 req/min (DB-backed), 25s timeout, bounded retries,
  `ai_logs` accounting — **verified in code**.
- XP/daily: server-side grading + idempotency (no client-trusted awards).
- Bug reports: auth-required RPC (`sb_submit_bug`); anon rejected (prior
  round). Signup/login/reset throttling: delegated to Supabase Auth
  defaults — **UNKNOWN** exact current limits (dashboard item).
- Recommendation: confirm Auth rate limits in dashboard; consider a
  per-IP signup guard if abuse appears. No change made blindly.

### S7 — Android surface — Severity: Medium class · Status: PASS by design, device test pending
- From ANDROID_SECURITY_AUDIT.md: `allowBackup=false`, widget receivers
  `exported=false`, deep-link routes whitelisted, no tokens in widget
  snapshots, no service-role key in the app, HTTPS-only backend calls.
  **Not yet device-verified** (no build in this environment) — listed in
  the debug-build checklist.

### S8 — Known operational item: unapplied grants migration — Severity: Low · Status: OPEN (owner action)
- `20261214_profiles_grants.sql` not applied (write-capable SQL session
  needed). Current app-safe workaround in place. Applying it is
  defence-in-depth; do it in a maintenance window with a smoke re-test.

## Previously reported items — current status

| Item | Status |
|---|---|
| Profile-sync 403 (cross-user PATCH path) | Fixed app-side, verified repeatedly |
| XP client forgery | Server-authoritative RPCs; probes pass |
| Anon access to XP/bug RPCs | Rejected (re-verified this round) |
| Tutor unauthenticated access | 401 (re-verified this round) |
| Service-role in frontend | None (scan this round) |

## Regression tests to keep green

`node tests/core.test.js` (33), tutor coverage (1000), plus the Atlas
probe (isolation + anon rejection + headers) re-run after any hosting,
auth or RPC change.
