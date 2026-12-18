# ArrowStudy — Progress Persistence & Sync Audit (2026-12-17)

Path: checkbox/tri-state click → `setOfficialProgress` (immediate UI update) →
`state.officialProgress[subjectKey][itemKey] = {status, topicTitle, unitTitle, updatedAt}`
→ localStorage save → debounced Supabase `study_state` sync with per-item merge.

Verified:
- **Refresh persistence:** Combined Mathematics and Chemistry checkbox states survive full
  page reloads in-browser (checked state + identical % after reload).
- **Deselect/restore:** archiving a subject preserves its officialProgress record; restoring
  brings topics and progress back unchanged.
- **Merge safety:** concurrent-edit merge test in core suite (official/topics/xp/pet survive
  concurrent session edits); cloud-read safety suite (13 tests: tri-state reads, push gating,
  stale-token rejection, single-flight) passes unchanged.
- **Isolation:** progress is inside the authenticated user's own state record; no schema or
  RLS changes in this release; no service-role credentials in frontend code.

Not verified (stated honestly): live multi-device Supabase round-trip and pgTAP execution —
no staging project is available in this environment (unchanged limitation from prior
releases). No migrations were applied; existing Physics/CM/Chemistry/ICT records are
untouched because imported structures merge-if-absent and reuse the same item-key scheme.
