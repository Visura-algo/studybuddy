# Atlas Disaster Recovery Report (Phase Eight)

Status labels are strict: a backup is **not** called verified until a
restore has actually been tested (Atlas rule). None has — stated plainly.

## Assets & recovery points

| Asset | Where it lives | Recovery path |
|---|---|---|
| Source code + content data (catalogue, banks, PDFs) | Git repo `Visura-algo/studybuddy` | Clone anywhere; Pages/Netlify redeploy in minutes. ✅ Trivially restorable |
| Supabase schema | `supabase/migrations/*` + `backend/schema.sql` | Re-appliable to a fresh project (order matters; `20261214` optional). ✅ Code-level |
| User data (accounts, profiles, study_state, XP ledger…) | Supabase project (single) | Dashboard export / SQL dump — **procedure exists, restore UNTESTED** |
| Per-user backup | In-app Settings → Export JSON | User-held copy; import restores to same account. ✅ Works today (client-side) |
| APK signing identity | **Does not exist yet** (no release key created) |/android build pending — create per ANDROID_BUILD_GUIDE.md, store outside repo + password manager |

## RPO / RTO — ESTIMATED (untested)

- **Code/site loss:** RPO ≈ 0 (git remote), RTO ≈ 5 min (redeploy Pages).
- **Supabase project loss:** RTO = hours (rebuild schema from migrations,
  restore data dump if one exists, repoint `js/config.js`, redeploy).
  RPO = age of last export — currently **undefined** (no scheduled export
  verified). This is the largest recovery gap.
- **Single-account loss:** user JSON backup import; otherwise unrecoverable
  server-side (by design — no admin editing of student documents).

## What is NOT verified (explicit)

1. No scheduled Supabase backup/export has been confirmed in the dashboard
   this round (**REQUIRES ACCESS** — check: Database → Backups; free-plan
   daily backups/PITR entitlement).
2. No restore onto a scratch project has been performed.
3. Migration `20261214_profiles_grants.sql` is unapplied (see DB report).
4. Android release keystore doesn't exist yet — first-release task.

## Recommended recovery test (next maintenance window, owner present)

1. Create a throwaway Supabase project (free).
2. Apply `backend/schema.sql` + migrations 20261210→20261215 in order
   (note: 20261214 in a write-capable session).
3. Export current project (dashboard data export or `pg_dump` via
   dashboard connection string — credentials are owner's, never in repo).
4. Restore into the throwaway project; point a *copy* of the site
   (`js/config.js` swapped locally) at it; sign in with a synthetic test
   account; verify state + XP + daily RPC.
5. Record timings → replace the ESTIMATED RPO/RTO above with MEASURED.
6. Delete throwaway project. Then schedule exports (weekly suffices at
   beta scale) with retention ≥4 copies.

## Rollback (deployment)

- Site: `git revert <bad-commit> && git push` (Pages rebuild ≈2 min;
  verified pattern used repeatedly this month).
- Migrations: designed additive (`IF NOT EXISTS`, new RPC versions);
  rollback = leave in place (backwards-compatible) or apply a corrective
  migration — never edit applied migrations in place.
- Android (future): previous APK remains downloadable from its GitHub
  Release; the download page version fields make the rollback explicit.
