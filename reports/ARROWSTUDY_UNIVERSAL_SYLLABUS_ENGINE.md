# ArrowStudy — Universal Syllabus Engine (2026-12-16)

## Architecture (unchanged core, extended data)
One engine serves every subject: `officialHtmlFor(catId)` renders any structure found in
`SB_OfficialSyllabus.subjects[catId]` — reference hand-verified data
(`official-syllabus-data.js`: Physics, Combined Mathematics, ICT A/L), previously generated
structures (12 subjects), and this release’s imported structures
(`official-syllabus-imported.js`: 7 more subjects), merged **without overwriting** existing
keys at load. Subject identity comes from the national registry (stable catalogue ID + DoE
code added last release); item identity is `unitId/topicId[/subtopicId]` from the structure
itself — stable across sessions and devices, never array positions or names.

## Layers
- **A — Official data:** per-subject `{name, units:[{id,title,topics:[{id,title,subtopics}]}]}`.
  Units/topics preserve official numbering in titles where the source prints it; three-level
  documents (when imported in future) flatten `x.y.z` levels into topics with numbering kept
  in titles, matching how the reference structures present topics.
- **B — Interface:** identical rendering for all subjects — collapsible units, topic rows,
  three-state control (☐/◐/☑ button **and** a real checkbox mirroring Completed), status
  labels, per-unit `done/total · %` chips, subject progress bar and counts.
- **C — Student progress:** `state.officialProgress[subjectKey][itemKey]` written by
  `setOfficialProgress` with timestamps, merged per-item on sync; notes attach via the same
  subject/topic keys in personal topics. One student’s records cannot touch another’s
  (per-account `study_state`, RLS unchanged).

## Loading & performance
Structures are static JS data files (no per-subject network requests); the imported file
loads with the app shell and merges in memory. Only the opened subject renders its full
topic list (hub cards show summaries). Progress updates are single-record writes through the
existing debounce/single-flight sync — no database writes per keystroke beyond the existing
save path.
