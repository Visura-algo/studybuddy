# ArrowStudy — Progress Persistence & Sync Audit (2026-12-16)

## Path (unchanged this release)
Checkbox click → `setOfficialProgress` writes `{status, topicTitle, unitTitle, updatedAt}`
into `state.officialProgress[subjectKey][itemKey]` → `save()` persists locally immediately
→ existing debounced single-flight Supabase `study_state` push merges per-item with the
cloud copy (newer timestamp wins per record; unrelated topics untouched).

## Verified
- **Refresh persistence:** Accounting checkbox checked in one session renders checked after a
  fresh page load with identical progress (1%, unit 1/3); Combined Mathematics likewise
  (previous release). Local persistence is the same `study_state` used by all progress.
- **Merge safety:** cloud-read safety suite (13 tests: tri-state reads, push gating,
  stale-response rejection, account-switch races, single-flight) passes unchanged.
  Per-item merge means two devices toggling different topics cannot erase each other;
  rapid clicks coalesce through the existing save debounce.
- **Isolation:** progress is inside the per-account state blob; no cross-user access path
  exists in frontend code; RLS is unchanged. No service-role keys anywhere in the frontend.
- **Existing records:** reference-subject progress (Physics/CM/ICT/Chemistry paths) untouched
  — imported structures merge-if-absent and cannot overwrite existing subjects or records;
  new topic IDs (e.g. Accounting `u1-t1`) cannot collide with existing keys.

## Not verified (stated honestly)
- Live multi-device sync against a real Supabase project (no staging project available in
  this environment; pgTAP suites remain unexecuted). Sign-out/sign-in restore uses the same
  stored state path proven by reload tests, but true second-device behaviour was not
  exercised this release.
