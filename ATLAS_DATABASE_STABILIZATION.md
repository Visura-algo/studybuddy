# Atlas Database Stabilization (Phase Four)

Repo-verified schema review (migrations `20261210`–`20261215` +
`backend/schema.sql`). **No production migration was created or applied**
(Atlas rule: approval first; also no workload evidence yet justifies new
indexes — see below). EXPLAIN/EXPLAIN ANALYZE require staging or dashboard
SQL access: **REQUIRES ACCESS**, explicitly not faked here.

## Schema inventory (VERIFIED)

Core sync/XP (the hot paths):

- `study_state` — PK `user_id`, JSONB document per user, RLS on.
  Lookups are PK-equality → index-satisfied by construction.
- `profiles` — PK `id`, RLS on (own-row policies; see grants note below).
- `xp_balances` (PK/unique per user), `xp_ledger` — unique `tx_id`,
  index `(user_id, created_at desc)` for history reads.
- `daily_challenges`/`daily_slots`/`daily_questions` — daily generation +
  answers; slot uniqueness per (challenge, subject) enforced in RPC logic
  with row locks.

Platform/admin/curriculum:

- `admin_roles`, `user_activity` (idx user+created, created),
  `ai_logs` (idx created, user+created — matches the rate-limit query),
  `admin_audit_log` (idx created), `bug_reports` (idx user+created).
- `syllabus_documents` (idx slug+status, level+status), chapters/topics
  (idx document/chapter + sort_order), learning outcomes, change logs.
- Legacy normalized tables in `backend/schema.sql` (subjects, tasks, notes,
  flashcards, …) — superseded by the `study_state` document model for sync;
  present in the base schema with RLS enabled.

Functions (all `SECURITY DEFINER` where privileged, with fixed search
paths in the reviewed migrations): `sb_require_user`, `sb_my_xp`,
`sb_get_daily_challenge`, `sb_submit_daily_answer` (grading + ledger +
SRS update in one transaction, idempotent by unique slot/tx),
`sb_claim_weekly_bonus`, `sb_claim_milestone_bonus`, `sb_submit_bug`,
admin RPCs, `handle_new_user` trigger, syllabus-verification helpers.

## Integrity findings

- **Duplicate XP prevention:** unique ledger tx ids + row locks in
  `sb_submit_daily_answer`; duplicate submission returns `already`
  (live-verified in earlier rounds; smoke this round: `sb_my_xp` totals
  consistent). ✅
- **Atomicity:** answer grading, XP award, bonus and revision-progress
  update happen inside one RPC transaction. ✅
- **Cross-device conflicts:** client-side `mergeCloudStates` is
  per-collection and timestamp-ordered for official progress; XP totals
  never decrease. Server `study_state` upsert is whole-document — two
  *simultaneous* same-version writes can still race (known, documented in
  STABILIZATION_REPORT.md); the pre-push version check + merge makes loss
  unlikely in normal use. **Residual risk noted, no change made.**
- **Grants:** migration `20261214_profiles_grants.sql` is committed but
  **not applied** (SQL Editor in prior sessions was read-only for GRANT;
  app routes around it with update-first profile sync). **Action for
  owner:** apply it from a write-capable SQL session, or formally accept
  the workaround. Not applied here (Atlas rule 12).

## Query-pattern assessment (code-verified, no EXPLAIN fabricated)

- Hot reads are PK/unique-index lookups (`study_state` by user, XP by user,
  daily by date+user) — no full-table scans identified in app code paths.
- `ai_logs` rate-limit check uses `(user_id, created_at)` — index exists.
- Admin stats aggregate over `user_activity`/`ai_logs` by created_at —
  indexes exist; these are low-frequency admin paths.
- Unbounded reads: curriculum document lists cap with `.limit(200)` in the
  client; study_state is one row per user by design.
- **No new index is recommended yet**: the candidate hot spots already have
  the matching indexes. Revisit with `pg_stat_statements` evidence from a
  staging project (Phase: staging setup — Atlas capacity plan).

## Connection management

- Clients only use PostgREST/Edge Functions (Supabase pooling); zero direct
  PG connections from app code. No connection-leak surface in the client.
  Pool sizing is a dashboard/plan setting — **REQUIRES ACCESS** to verify
  against current load; do not raise blindly (Atlas rule).

## Backup & recovery status

- Supabase free-plan backups/PITR availability: **UNKNOWN** (dashboard
  item; free tier historically offers daily backups without PITR).
- Per-user export exists in-app (JSON backup) — user-level recovery path.
- Repo + migrations fully describe the schema (rebuildable), but data
  restore has **not been tested** — see ATLAS_DISASTER_RECOVERY_REPORT.md
  for the tested/untested split and the restore-test protocol.
