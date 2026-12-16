# ArrowStudy — Security & Data Integrity Audit (2026-12-16)

## Scope of this release
No authentication, Supabase schema, RLS, or sync-architecture changes were made. The only
data-model changes are additive profile flags (`subjectsConfirmed`,
`needsSubjectConfirmation`, defaulting false) normalised by `ensureLearningState`, which is
backward-compatible with all existing saved states (verified by the core/upgrade suites).

## Data preservation
- `ensureDefaultSubjects` legacy migration **adds and deletes nothing**; it only sets the
  confirmation flag. Pre-existing subjects (including former auto-assigns) remain intact
  until the student deselects them; deselection (`deselected = true`) never deletes subjects,
  topics, notes, tasks, XP or pet data — reactivation restores them (browser-verified:
  deselect → archived section → reactivate → subject and topics back).
- Onboarding save deselects only untouched legacy defaults (no slug, no units, not selected);
  anything with a catalogue slug or syllabus units is preserved.
- Daily-revision eligibility excludes deselected subjects without touching history
  (unit-tested); revision/flashcard records for deselected subjects are retained.

## Isolation & sync
- User state remains keyed by the authenticated account's existing storage/sync path
  (`study_state` JSON with per-item merge). Cloud-read safety behaviours (tri-state read,
  push gating, stale-response rejection, single-flight) are covered by the 13-test
  cloud-read-safety suite, passing unchanged.
- Coverage/registry data (`data/papers-index.json`, `js/papers-data.js`, textbook/syllabus
  files) is static public catalogue content — it contains no user data and no secrets.
  No service-role keys or credentials exist in frontend code (Supabase anon key only, as
  before, configured by the user in Settings).

## Known limitations (unchanged, stated honestly)
- No staging Supabase project is available in this environment, so the pgTAP suites
  (`daily_assignment_test.sql`, `community_rls_test.sql`) remain **unexecuted**; server-side
  RLS/concurrency claims are therefore NOT VERIFIED. No production migrations were applied
  in this release, and Community remains hard-disabled.
- Cross-device sync was verified at the state-merge logic level (unit suites), not against a
  live multi-device Supabase project.
