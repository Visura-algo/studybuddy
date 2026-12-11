# Atlas Initial Findings (Phase Zero)

Read-only audit at HEAD `08b62c2`. No code, schema, Supabase settings or
deployment were modified to produce this report. Companion files:
ATLAS_ARCHITECTURE_MAP.md, ATLAS_CURRENT_HEALTH_REPORT.md.

## Verified directly (code inspection + live probes)

1. **RLS isolation holds** — cross-user `study_state` read returns 0 rows;
   anon XP RPC rejected; tutor function 401 without auth; PostgREST spec
   not anonymously exposed. (Measured this round.)
2. **XP is server-authoritative** — grading/ledger/bonuses in SECURITY
   DEFINER RPCs with unique tx ids; client cannot forge awards (probes in
   prior rounds, path unchanged).
3. **No secrets in repo** — only the public anon key; Groq + service-role
   keys exist solely as Edge Function server env. Android signing material
   is git-ignored (and not yet created).
4. **Sync safety nets exist** — version-checked pushes, per-collection
   merge, visible retry; offline-first local saves; no unverified XP.
5. **Cosmic default + mobile switcher live** (`c595039`) — new/no-preference
   accounts get Cosmic, explicit preferences preserved (unit + live verified).
6. **Health at beta scale** — smoke journey 0 errors; warm reads ~200 ms,
   cold sign-in ~1 s (measured). Prior audit: 20 concurrent users OK.

## Requires Supabase dashboard / additional access

- DB size, compute %, connection counts/pool saturation, slow queries,
  lock contention, index-usage statistics (`pg_stat_*`).
- Auth metrics: registered users, MAU, sign-in error rates, configured
  rate limits, email-confirmation/reset behaviour in production settings.
- API usage: egress, request rates, Edge Function invocations/latency,
  Groq quota consumption and cost headroom.
- Backup schedule/retention/PITR entitlement on the current plan, and a
  restore test onto a scratch project.
- Applying migration `20261214_profiles_grants.sql` (needs write-capable
  SQL session; defence-in-depth, app currently routes around it).

## Requires additional infrastructure

- **Staging Supabase project** — prerequisite for any load testing beyond
  smoke, EXPLAIN work, and safe migration rehearsals.
- **JDK + Android SDK + emulator/device** — prerequisite for the debug APK,
  widget validation and on-device Cosmic performance numbers. (Portable JDK
  zip is downloaded locally; SDK install/emulator are the remaining steps.)
- **Alerting beyond the uptime workflow** (the k6/probe checks exist as
  scripts; scheduling + notification channel are owner decisions).

## Top 10 risks (ranked by severity × likelihood at current scale)

| # | Risk | Severity | Evidence |
|---|---|---|---|
| 1 | **Single free-tier Supabase project is a SPOF** for auth+data+AI; plan ceilings (size/egress/connections) unmeasured this audit | High | Architecture map; metrics REQUIRE ACCESS |
| 2 | **No verified backup/restore** — schema is in git, data restore untested; RPO undefined | High | DR report (prior round), unchanged |
| 3 | **No staging** — every deploy (and any future migration) is production; load/EXPLAIN work blocked | High | Repo inventory: no staging config |
| 4 | **Version skew between hosts** — Netlify serves an older build while Pages is current; users on the Netlify URL miss fixes | Medium | Live host comparison (prior rounds) |
| 5 | **Whole-document sync ceiling** — `study_state` JSON grows with user history; simultaneous same-version writes can race despite merge protection | Medium | Code-verified sync design (STABILIZATION_REPORT) |
| 6 | **Android release path unbuilt** — widgets/Cosmic-on-Android code-complete but never compiled or device-tested; no signing identity yet | Medium | ANDROID_DEBUG_BUILD_REPORT (prior round) |
| 7 | **Missing browser security headers** on Pages (no CSP/XCTO/Referrer/Permissions) — hosting limitation | Medium-Low | Measured headers this round |
| 8 | **Unapplied grants migration** `20261214` — defence-in-depth gap on `profiles` | Low-Medium | Migration committed, not applied |
| 9 | **CDN supply-chain float** — Supabase JS `@2` (unpinned minor), fonts; Lucide is pinned | Low | `app.html` script tags |
| 10 | **AI cost/quota blind spot** — rate-limited per user but aggregate Groq consumption unmeasured from here | Low | Edge code verified; usage UNKNOWN |

## Prioritized implementation plan (for your approval — nothing started)

**P0 — before growth / before any migration**
1. Dashboard metrics capture (DB size, egress, connections, auth stats,
   Groq usage) → replaces every UNKNOWN in the health report.
2. Backup verification + one scratch-project restore test (DR protocol
   already written).
3. Apply `20261214_profiles_grants.sql` in a maintenance window + smoke test.
4. Create staging Supabase project; run k6 ladder 25→50→100 there
   (`tests/load/` harness already built and production-guarded).

**P1 — hardening**
5. Resolve host skew: resume Netlify deploys (credits) with `_headers`
   (CSP et al.) tested there, or retire the Netlify URL publicly.
6. Vendor-pin Supabase JS locally (like PDF.js); verify Auth rate limits.
7. Scheduled deep-health probe (anon rejection + isolation) in CI with alerting.

**P2 — Android release track**
8. Finish SDK install → debug APK → emulator validation → physical device
   (widgets, Cosmic perf, theme persistence) → signing key (outside repo)
   → GitHub Release → activate download page.
9. Only if measured (document size / egress): CI minification, then
   normalized-sync design for `study_state`.

**Explicitly not recommended now:** paid-plan upgrades (no measured need),
index additions without EXPLAIN evidence, microservices, Play Store.

---

*Phase Zero stops here, per instructions. No further changes will be made
until you review these findings.*
