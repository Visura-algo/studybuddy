# Atlas Resilience Plan (Phase Eight)

Existing behaviours are **VERIFIED** in code; gaps are labelled. No student
content, tokens or credentials are ever logged by design (client error log
captures messages + page only; `ai_logs` stores feature/model/duration,
not prompt content).

## Failure modes & current behaviour

| Failure | Current behaviour | Verdict |
|---|---|---|
| Database/API outage | App is localStorage-first: local save always succeeds; cloud push retries with visible sync status (`save()`/`scheduleCloudSave` + retry from stabilization work). Reads fall back to local state. | ✅ Graceful; no data loss on device |
| Network outage | Offline shell via service worker; built-in tutor + all local features work; XP answers queue locally and are **server-graded on sync** — nothing awarded unverified. `mergeCloudStates` prevents stale overwrites of newer server data. | ✅ |
| AI provider outage | Built-in rule-based tutor answers offline; cloud path has 25s timeout + bounded retries/model fallback, then a clear error — no infinite retry loop. | ✅ |
| Auth outage / expired session | Private data stays in per-account local storage; cloud sync requires a valid session; account switch loads only that account's state. Server RLS re-validates every request regardless of client state. | ✅ |
| Deployment failure | Static site: previous commit remains deployable from git; Pages builds from `main`. Rollback = revert/redeploy previous commit (minutes). Migrations are additive/IF NOT EXISTS; `20261214` still unapplied (no-op risk accepted, see DB report). | ✅ with runbook below |
| Duplicate submits | XP/daily RPCs idempotent (unique tx/slot); client save is idempotent upsert by user PK. | ✅ |

## Monitoring today

- GitHub Actions uptime workflow (`.github/workflows/uptime.yml`) checks
  site + Supabase health on a schedule.
- Client error log (`sb_error_log`, last 20) attached to in-app bug reports
  (`bug_reports` table) — students are the beta telemetry channel.
- Supabase dashboard: auth/API/DB metrics — **owner-visible only**.

## Gaps & recommendations (prioritised)

1. **No alerting** beyond the uptime workflow → add a scheduled check that
   also probes `sb_my_xp` rejection + tutor 401 (script exists conceptually
   in the Atlas probe) and fails loudly in Actions. (Repo-level, cheap.)
2. **No request IDs** across client→PostgREST→Edge Function → add an
   `x-request-id` header generated client-side and logged in `ai_logs`
   for tutor calls; PostgREST has no server log access without dashboard.
3. **No automated backup verification** → see disaster-recovery report.
4. **No staging** → every deploy is a production deploy. Mitigation until
   staging exists: Pages deploy-preview discipline (verify on the live
   URL immediately after push, as done this round) + git revert readiness.
5. AI circuit breaker: present de facto (timeout + bounded retries +
   built-in fallback); formalize only if Groq errors become frequent.

## Operational runbooks (short forms)

- **Site broken after deploy:** `git revert HEAD && git push` → Pages
  rebuilds previous known-good (~2 min). Verify `/` + `/app.html`.
- **API errors spiking:** check Supabase status + dashboard API logs;
  app degrades to offline mode automatically; communicate "progress saves
  on this device" (already the UI copy).
- **Tutor cloud down:** built-in tutor keeps working; check Edge Function
  logs + Groq status; rotate key via dashboard secret if leaked (never in repo).
- **Account data concern:** user can export JSON backup in Settings;
  admin audit log (`admin_audit_log`) records admin actions.
