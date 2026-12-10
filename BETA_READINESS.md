# StudyBuddy — Beta Readiness Report (2026-12-10)

## Deployment status (exact)
| Host | Commit | Status |
|---|---|---|
| GitHub Pages (beta host) | `15b6240` lineage — last functional `1393ddf`/`654069e` line, built | ✅ Live, verified |
| Netlify | `9f0aed7` | ⚠️ Outdated by design: production deploys paused (free-plan credits exhausted, period Nov 28–Dec 27). Auto-resumes at the Dec 28 cycle start. **Do not describe Netlify as updated until its published commit matches `main`.** |

Both hosts deploy the same repo (`Visura-algo/studybuddy`, branch `main`, publish root);
Netlify additionally applies `netlify.toml` (no-store `sw.js`, `/app` rewrite). Data is shared:
one Supabase backend for both origins (local/demo storage is per-origin by design).

## Supabase usage snapshot (dashboard, FREE plan, NANO instance)
| Metric | Used / Limit |
|---|---|
| Egress (this cycle) | 0.00 / 5 GB displayed (metric lags; load audit transferred only MBs) |
| Database size | 29 / 500 MB |
| Monthly active users | 27 / 50,000 |
| File storage | 0 / 1 GB |
| Log ingestion | 0.00 / 1 GB |

First ceiling to watch is egress under heavy whole-state syncing (see PERFORMANCE_AUDIT.md);
the conflict pre-check now fetches only `updated_at` unless a conflict is detected.

## Account isolation verification (synthetic accounts, live REST probes)
- Own state read/write ✓ · other user's state/ledger invisible (RLS) ✓
- bug_reports: submit-as-self ✓, others see none of your rows ✓, anon submit rejected ✓,
  forged user_id insert rejected (42501/RLS) ✓
- profiles: own UPDATE ✓, cross-user PATCH = 0 rows, victim unchanged ✓
- XP: server-authoritative RPCs; duplicate claims blocked; fake client balances ignored ✓

## Monitoring in place for beta
- **Uptime:** GitHub Actions workflow `.github/workflows/uptime.yml` (every 30 min + manual)
  checks GitHub Pages, Netlify and the Supabase REST root; failures fail the run and notify
  the repo owner by GitHub email. First run failed on a too-strict check (Supabase 401 treated
  as down) — fixed and re-ran green (7 s). Note: scheduled GitHub cron can drift/delay.
- **Client errors:** in-app error log (last 20, on-device) auto-attached to bug reports.
- **Bug reports:** Settings → *Report a bug* → `sb_submit_bug` RPC (auth required, owner-stamped).
  Demo/offline reports queue on-device. Owner reads them in Supabase Table Editor (`bug_reports`)
  or SQL (owner role bypasses RLS in dashboard).

## Dependency pinning
- Lucide pinned to **0.469.0** (CDN, all 3 pages) — previously `@latest`.
- supabase-js pinned to major `2` via jsDelivr; Three.js pinned `0.158.0` (lazy-loaded).
- Recommendation before GA: vendor or SRI-pin all CDN assets.

## Known limitations (do not over-claim)
- Netlify production is behind until the Dec 28 credit refresh (or a paid upgrade by the owner).
- `20261214_profiles_grants.sql` is committed but **not yet applied** (dashboard SQL session
  here is read-only for GRANTs); the app no longer depends on it (update-first sync).
- Whole-document sync: sequential cross-device use is conflict-protected; truly simultaneous
  edits in two sessions within the same second can still race (documented in STABILIZATION_REPORT.md).
- Syllabus/textbook coverage is partial (15 Verified / 29 Partially / 73 Pending of 117) — see SYLLABUS_COVERAGE.md.
- Mobile verified by emulation/CSS audit only; **no physical-device or Firefox/Edge/Safari test**.
- Disposable QA accounts exist in Supabase from audits (test data only; deletable via Admin).

## Beta entry checklist
- [x] Pages deployment live on latest code, console-clean logins
- [x] Auth + cloud sync + isolation probes passing
- [x] Syllabus/Textbook/Daily/Pet flows live-tested
- [x] Bug-report channel + uptime checks active
- [x] Student beta guide published (`BETA_GUIDE.md`, linked from Settings)
- [ ] Owner: apply `20261214` GRANT migration when a write-capable SQL session is available
- [ ] Owner: confirm Netlify credit top-up or wait for Dec 28 refresh, then re-verify Netlify commit
