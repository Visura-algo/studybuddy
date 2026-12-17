# ArrowStudy — Reference Syllabus Engine Audit (2026-12-16)

Inspection of the existing reference implementations (Physics, Combined Mathematics,
Chemistry/ICT pathways) before any expansion changes.

## Source files
- `js/official-syllabus-data.js` — hand-verified reference structures: `physics` (11 units,
  18 topics), `combined-mathematics` (2 units, 40 topics), `ict-al` (13 units, 21 topics),
  each `{id, title, topics:[{id, title, subtopics:[{id,title}]}]}` under
  `SB_OfficialSyllabus.subjects`, with catalogue-level `source`/`version`.
- `js/official-syllabus-generated.js` — same shape for 12 further subjects, extracted earlier
  from verified NIE PDFs; merges into `SB_OfficialSyllabus.subjects` **without overwriting**
  existing keys (the pattern this expansion reuses).
- `js/app.js` — `officialHtmlFor()` (rendering), `triBtnHtml()` (three-state control),
  `officialDisplayStatus()` (parent derives from subtopics), `official-cycle` click handler,
  `data-change-official` checkbox change handler, `hubDetailHtml()`/`hubCardsHtml()`.
- `js/store.js` — `officialItemStatus`, `setOfficialProgress(state, subjectKey, itemKey,
  status, meta)`, `officialLeafItems`, `officialProgressSummary`, `subjectProgressSummary`,
  `completedTopicsFor` (Daily Revision eligibility), state merge/sync helpers.
- `js/syllabus-docs-generated.js` — 59 syllabus document records (PDF files + metadata:
  subject, level, stream, language, version, sourceUrl) for the Syllabus Library (separate
  system; documents are not themselves topic structures).

## Data structures & identity
Subject key = catalogue ID (e.g. `physics`, `combined-mathematics`, `ict-al`).
Item key = `unitId/topicId[/subtopicId]` using the structure's stable IDs — never display
names or array positions. Topic titles preserve official numbering text where the source
structure includes it (e.g. Physics topics carry “(1.1)”-style suffixes).

## Checkbox behaviour (reference)
- Tri-state button ☐ Not Started → ◐ In progress → ☑ Completed → cycles. Clicking a topic
  with subtopics propagates the same status to all its subtopics; completing all subtopics
  derives the parent as completed (and vice versa), so parent/child are never double-counted
  in summaries (leaf-based counting in `officialProgressSummary`).
- Progress = completed ÷ total trackable items ×100 (rounded), remaining = total −
  completed − in-progress; unit chips show completed/total and %. Empty structures return
  zeros (no division by zero); the UI suppresses 0/0 fractions.
- A real `<input type="checkbox">` (added in the platform release) mirrors Completed state
  and writes through the same `setOfficialProgress` path.

## Persistence & sync
Student progress lives in `state.officialProgress[subjectKey][itemKey] =
{status, topicTitle, unitTitle, updatedAt…}` inside the existing `study_state` JSON,
persisted locally first and synced via the existing Supabase row with per-item merge
(`mergeCloudStates` + timestamps) — concurrent edits to different topics survive, and the
cloud-read safety suite (13 tests) guards the read/push gates. No separate progress system
exists; dashboard, analytics, planner topic picker, Daily Revision eligibility
(`completedTopicsFor` reads completed official topics) and spaced repetition all read this
same record.

## Subject-specific differences found
- Reference structures differ in depth: Physics uses subtopics heavily; Combined Mathematics
  is two large units with many topics; ICT (A/L) 13 units. Generated structures vary
  (competency-based NIE templates). The render layer already handles both (optional
  subtopics, `<details>` units/topics), confirming one engine suffices.
- Chemistry has a hosted resource book and a Sinhala syllabus document record but **no
  official topic structure** in either data file — it is a priority extraction target.

## Migration risks & recommendation
- IDs are the risk: imported structures must use stable, document-derived IDs and must never
  overwrite existing subject keys (merge-if-absent pattern, as in the generated file).
- Extraction from NIE competency tables must be validated against the documents’ own
  competency-level counts before import; mismatches stay in personal-topic mode.
- Recommendation: one extractor (`scripts/extract-syllabus.py`) → one merged data file
  (`js/official-syllabus-imported.js`, merge-if-absent) → existing engine unchanged.
