# ArrowStudy — Universal Syllabus Engine (2026-12-17)

One engine serves every subject; there are no per-subject checkbox implementations.

## Layers
- **A. Official data (`SB_OfficialSyllabus.subjects`)** — merged at load in browser order:
  `official-syllabus-data.js` (Physics, Combined Mathematics, ICT A/L reference structures)
  → `official-syllabus-generated.js` (12 earlier extractions) →
  `official-syllabus-imported.js` (9 newly validated extractions). Each merge is
  **merge-if-absent**: existing subject keys are never overwritten, so reference behaviour
  cannot regress when new data lands. Subject identity = catalogue ID; item identity =
  `unitId/topicId[/subtopicId]` from the structure's stable IDs (never names/indexes).
- **B. Interface (`officialHtmlFor` in `js/app.js`)** — subject heading, official % chip,
  progress bar, completed/in-progress/remaining counts, collapsible units/chapters,
  per-topic rows. Every trackable topic gets **both** the reference tri-state button
  (☐ Not Started → ◐ In progress → ☑ Completed → cycles) **and** a real checkbox mirroring
  Completed, both writing through the same `setOfficialProgress` path. Subtopic parents
  derive status from children (all completed → completed; any touched → learning), and
  cycling a parent propagates to its subtopics — parent/child are never double-counted
  (leaf-based counting).
- **C. Student progress (`state.officialProgress[subjectKey][itemKey]`)** — `{status,
  topicTitle, unitTitle, updatedAt}` inside the existing `study_state` JSON; local-first
  persistence, Supabase sync with per-item merge + timestamps, cloud-read safety gates
  (13-test suite). One student's records never touch another's; official data is shared
  read-only.

## Registry-driven loading
Opening a subject resolves: catalogue ID → official structure (if any) → personal units →
student progress → render. New subjects join the engine by adding validated data +
registry metadata only (see `scripts/extract-syllabus.py`); no app-code changes per subject.
Subjects without a verified structure render the identical personal-topic section with an
honest “official syllabus awaiting verified document” label.

## Integrations (same topic identity everywhere)
Dashboard/next-up progress, My Syllabus checkboxes, planner topic picker, Daily Revision
eligibility (`completedTopicsFor` — only Completed official topics), spaced-repetition
flashcards (`ensureRevisionFlashcard` keyed by question/topic), analytics
(`officialProgressSummary`), and mobile Continue Learning all read the same records.
