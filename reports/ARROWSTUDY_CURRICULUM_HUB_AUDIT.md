# ArrowStudy — Curriculum Hub Audit (2026-12-16)

## Core-subject logic removed
- `store.js`: `defaultSubjects()` now returns `[]` (kept exported for compatibility) and
  `blankState()` starts every new account with **zero subjects**. The former behaviour that
  pre-seeded Mathematics/Biology/Physics/Chemistry/ICT on every new account is gone.
- Legacy migration `ensureDefaultSubjects()` now **adds and removes nothing** (returns 0). For
  accounts whose existing subjects were never explicitly chosen (no `profile.subjects` /
  `subjectIds` / `mainSubjects`), it sets `profile.needsSubjectConfirmation = true`; explicit
  selections set `subjectsConfirmed = true`. The Curriculum Hub shows a confirmation banner
  (en/si/ta) asking such students to keep only subjects they actually study.
- Onboarding O/L subject list no longer pre-checks personal subjects (which could be legacy
  auto-assigns) — only the student's explicit profile choices are pre-checked.
- Onboarding save now **deselects untouched legacy defaults** (subjects with no catalogue slug
  and no syllabus units that are not part of the explicit selection). Deselection hides a
  subject everywhere active while preserving all notes/topics/history; re-adding restores it.
- O/L catalogue category `compulsory` renamed to `foundation` (11 subjects) in
  `curriculum-data.js`; UI labels "⭐ Core subject(s)" replaced with translated
  "Foundation subject(s)". No `compulsory` category or "Core subject" text remains in app code
  (verified by grep + tests). Foundation is an organising category only — nothing is
  auto-selected from it. The religion group remains a student-chosen slot, never preselected.
- A/L mains keep the verified exam rule (exactly three distinct ordered main subjects,
  General English / Common General Test as separate optional entries) with a "not decided yet"
  provisional path; any further subject can still be added anytime from the Curriculum Hub.

## Subject selection (single source of truth)
State `subjects[]` (with `slug` for catalogue subjects) is the one selection list.
- Onboarding: level → stream (A/L) → subject checkboxes/selectors → confirm; saved to
  `profile.subjects/subjectIds/mainSubjects` + `state.subjects`, persisted via the existing
  localStorage + Supabase `study_state` sync (unchanged architecture, per-item merge).
- Curriculum Hub: search, category/stream chips, Add/Open per subject, selected-count chip,
  **Clear selection** action, confirmation banner, and per-subject **Remove subject** in the
  detail view. My Syllabus keeps the existed Remove/Add-back (archive) controls.
- Deselected subjects are excluded from: dashboard subject rows/rings, mobile Continue
  Learning, subject dropdowns (`subjectOptions` filters `!deselected`), Daily Revision
  eligibility (`dailyEligibleSubjects` filters deselected — unit-tested), planner task subject
  choices, and hub cards (treated as not-selected). Notes, topics, XP and history are preserved
  and return on re-selection (browser-verified).

## Coverage & unified engine
- Catalogue: **53 O/L + 64 A/L = 117 subjects** (names cross-checked against DoE timetables in
  an earlier audit; no topics invented here).
- Every subject renders through the **same** `hubDetailHtml` engine: official syllabus topics
  (where a verified structure exists in `official-syllabus-generated.js` — 12 subjects,
  103 topics) with **real checkboxes** (`data-change-official`, synced with the ☐/◐/☑ tri-state
  button) and subtopics, plus personal units/topics with checkboxes, status select, confidence,
  difficult flag, per-topic note, +Task/+Note actions. Subjects without a verified official
  structure show the identical personal-topic engine and an honest "official syllabus pending"
  label — no fabricated topics. Progress = completed ÷ total from saved records only
  (`subjectProgressSummary`), empty subjects yield 0 without division errors, A/L and O/L
  records are keyed separately by catalogue slug.

## Verification
- Unit: new platform test (zero defaults, migration adds 0 + confirmation flag, foundation
  category = 11, no core/compulsory in app code, deselected excluded from daily eligibility);
  core suite updated (33/33), upgrade 21/21, tutor 1000/1000, cloud-safety 13/13.
- Browser (360px CDP + reload): add Combined Mathematics in Curriculum Hub → detail opens;
  official checkbox false→true with progress 3%; after full page reload still checked at 3%;
  deselect in My Syllabus → archived section shown, progress preserved; reactivate → subject
  and topics back. 0 console errors.
- Sync: no schema or RLS changes in this release; selections ride the existing
  `study_state` JSON sync with per-item merge (cloud-read-safety suite passes). No production
  migrations were applied; no user data was deleted or reset (legacy subjects are preserved
  and merely flagged for confirmation).
