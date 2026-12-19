# ArrowStudy — Grade-Aware System Audit

**Branch:** `feat/grade-aware-system` · **Date:** 2026-12-19 · **Phases:** D–G (Objective B)

## Objective

One central grade context (Grades 9–13) controls every surface — textbooks, papers, resources,
planner, revision, analytics and progress — with a strict isolation rule:

> Selecting a grade must never return another grade's resource, unless the resource is
> explicitly verified as shared (e.g. "12-13" A/L books).

## The one grade-matching rule

`gradeIncludes(value, grade)` in `js/store.js` is the **only** grade-matching function in the
codebase. It:

- parses grade numbers from **both** sides, tolerating display encodings
  (`"Grade 10"`, `"Grades 12–13"`, `"12-13"`, `10`);
- treats shared ranges (`"12-13"`, `"9-11"`, comma lists) as matching each contained grade;
- enforces the strict rule: a value with **no verified grade matches nothing** — such books get
  their own demoted group, they are never silently assigned to the selected grade.

`effectiveGrade(state)` resolves the profile grade (`{ grade, level }`, null when unset);
`gradeLabel(grade)` renders display text. All three are exported via StudyCore.

## Surface-by-surface wiring (Phase E/F)

| Surface | Behaviour | Honest fallback |
|---|---|---|
| Curriculum Hub | Active grade chips per hub level (9/10/11 or 12/13 + "All grades"); writes `state.profile.grade` through `isValidGradeForLevel` validation. "All grades" is explicit, never a default. | Rejected grades toast the valid range. |
| Hub textbook panel | Matched books first; other grades collapsed into "Other grades — not part of Grade X"; no-verified-grade books in their own group. | "No verified book for Grade X" message; aggregate progress still computed over all books. |
| Textbook Library | Grade filter pre-syncs with the profile grade (resolving display encodings); manual override sticks until the central grade changes; matching via `gradeIncludes`. | "No verified Grade X books in this library yet — showing all grades honestly" chip. |
| Paper Hub | Central grade pre-syncs the **level** filter (papers sit at level granularity — O/L exam after Grade 11; A/L = Grades 12–13). Nothing per-paper is invented. Labelled chip "Grade 10 → O/L (exam after Grade 11)". | Manual override + "show all levels" reset chip. |
| Daily Revision | Question bank entries carry verified grades (current bank: `12-13`, validated against NIE A/L 2017 syllabuses). Picks filter through `gradeIncludes`. Today's challenge is stamped with the grade at creation and **re-rolls only while nothing is answered**. | `no-grade-questions` status → "No validated Grade X questions for this subject yet — we never serve questions from another grade." |
| Dashboard | Daily-revision rows surface the same slot statuses incl. `no-grade-questions`. | — |
| Planner / analytics | Tasks, study sessions and exams receive a `grade` stamp **at write time**. Existing records are never backfilled. | Unstamped records surface as `ungraded` in analytics — never mislabelled. |

## Isolation guarantees (Phase G verification)

**Unit tests** — `tests/grade-context.test.js` (22 checks):

- `effectiveGrade` valid/invalid/boundary grades; empty grade → every-grade view.
- `gradeIncludes`: shared ranges, comma lists, display encodings on both sides,
  no-verified-grade matches nothing.
- Integration: Grade 10 filter over all textbook-curriculum books → **74 matched, 0
  no-verified-grade leaks, 194 other grades demoted**; zero other-grade leaks.
- Revision: Grade 12/13 get the shared 12-13 question; Grade 10 **never** does (honest
  fallback); O/L-only bank is refused for A/L grades and vice versa; grade change re-rolls an
  unanswered challenge; an answered challenge is never discarded.

**All suites green:** grade-context 22, core 33, upgrade 23, cloud-read-safety 13,
textbook-curriculum 11.

**Live browser QA** (local server, fresh SW + caches, demo account):

- Grade chips 9/10/11, 12/13, "All grades" render and validate per level.
- Mathematics hub: Grade 10 → only the 4 G10 books top-level; 9 G9/G11 books inside the
  collapsed "Other grades" group. Same isolation verified for G9, G11, G12, G13.
- Shared "12-13" verified both live (`english-al` resource book matches 12 and 13, not 10) and
  in the library ("Grades 12–13" option).
- Daily revision: Grade 10 → three honest no-grade-questions cards; Grade 12 → real validated
  A/L questions; grade switch re-rolls the unanswered challenge. No console errors.
- QA surfaced and fixed: display-string grade matching, library re-sync on grade change,
  daily-challenge re-roll (commit `0184974`).

## Progress-safety rules (Phase D, unchanged)

- `textbookProgress` / `officialProgress` keys are untouched — book edition keys already embed
  the grade via `book.key`, so progress isolation comes from grade-filtered rendering. No
  migration, nothing lost, no cross-grade progress mixing.
- Grade stamps are additive write-time fields; no destructive migration exists in this branch.

## Known limits (stated, not hidden)

- No overall-completion percentage is shown anywhere that could hide missing subjects.
- The current question bank is A/L-verified (`12-13`); O/L questions must be added with their
  own verified grade before Grade 9–11 students see questions — until then they see the honest
  fallback, never borrowed questions.
- Paper Hub cannot go finer than level granularity because the paper index has no numeric
  grade data; the chip labelling makes this explicit.
