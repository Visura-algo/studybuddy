# ArrowStudy — Central Grade Context: Architecture Plan (Phase D)

Status: design (Phase D of the grade-aware system spec)
Branch: `feat/grade-aware-system`
Requires: honest, verifiable grade data only; pending states stay labelled.

## 1. Goal

One central grade context (Grade 9–13) controls every grade-sensitive surface:
curriculum hub, textbooks, papers, resources, planner, revision, analytics and
progress. Selecting Grade 10 must **never** surface another grade's resource
unless that resource is explicitly verified as shared (e.g. "12-13" A/L books).

## 2. Where the context lives

**Single source of truth: `state.profile.grade`** (string `"9"`…`"13"`,
already persisted and cloud-synced as a number by `js/app.js:176`).

Derived, non-persisted helpers go in `js/store.js` (exported via `StudyCore`,
next to the existing `normalizeLevel` / `gradesForLevel` /
`isValidGradeForLevel` at store.js:608–625):

```js
// effectiveGrade(state) -> { grade: '12'|null, level: 'OL'|'AL'|'' }
// gradeIncludes(bookOrGradeValue, grade) -> bool
//   handles single-grade "10" and shared "12-13" encodings
// gradeLabel(grade) -> 'Grade 10'
```

Rule: `gradeIncludes` is the **only** grade-matching function in the codebase.
No component may hand-roll its own grade filter. Shared `"12-13"` values count
as matching both 12 and 13; a book with no verified grade matches nothing
(pending), and is displayed in a clearly-labelled "no verified grade" group,
never silently assigned to the selected grade.

## 3. Current state (verified by recon)

| System | Grade data today | Gap |
|---|---|---|
| `state.profile.grade` | persisted, cloud-synced | drives **nothing** |
| `SB_TextbookCurriculum` books | per-book `grade` "9"–"13" / "12-13" | hub ignores grade; shows all books of a subject |
| `SB_Textbooks` library (6 books) | `grade` string + `level` | manual `tbGradeF` filter, disconnected from profile |
| Paper index (2,419 records) | `level` AL/OL only | no numeric grade (AL is inherently 12–13) |
| Question bank (52 questions) | none | AL content implicitly; needs `grade` field |
| Official syllabus data | implicit A/L, no field | fine once labelled `grade: "12-13"` |
| Progress namespaces | keyed by subject only | book keys embed edition (which implies grade) — **no migration needed** |
| Hub / planner / revision / analytics | no grade dimension | must read central context |

Key constraint honored: `textbookProgress`/`officialProgress` keys stay
unchanged — book edition keys (`book.key#vol:ch/topic/sub`) already carry the
grade via the book, so cross-grade progress mixing is impossible as long as
rendering filters books by grade. **No destructive migration.**

## 4. Changes per surface

### 4.1 Grade selector (central control)
- Settings + onboarding already write `profile.grade` (validated by
  `isValidGradeForLevel`). Keep as the canonical setter.
- Curriculum Hub header: upgrade the passive grade chip (app.js:1161) into an
  active selector (`hub-grade` action) that writes `profile.grade` through
  store validation — one click, all surfaces follow.
- When `profile.grade` is empty: surfaces show **all** verified grades with
  clear "showing every grade" labelling (never a misleading single-grade view).

### 4.2 Curriculum Hub (app.js)
- `hubFilteredSubjects()` gains an optional grade axis only where the
  registry has verified grades (Phase B output feeds `SB_Curriculum`
  `grades` per subject).
- `textbookHtmlFor(catId)` (app.js:1009–1070): group books by
  `gradeIncludes(book.grade, activeGrade)`; selected grade's books first,
  shared "12-13" books marked "shared", other grades collapsed into a
  clearly-labelled "Other grades" section (visible but demoted — prevents
  accidental tick-offs against the wrong grade).
- Books whose status is `pending` keep their honest pending message.

### 4.3 Textbook Library (vTextbooks)
- `tbGradeF` defaults to `profile.grade` when set; the manual filter remains
  but is pre-synced. Manual "ALL" explicitly overrides for the session.

### 4.4 Paper Hub
- Add a `grade` facet derived from `level` (OL ⇒ 9/10/11 exam-year focus 11;
  AL ⇒ 12/13), plus default-filter from profile grade when set.
- Index gains a computed `grade` field at generation time (no fabrication:
  OL papers = exam-year Grade 11 emphasis labelled as such; AL papers
  "12-13" shared).

### 4.5 Question bank / Daily Revision
- `q()` factory gains optional `grade` (default `"12-13"` for existing A/L
  content — they are A/L resource-book questions).
- `pickDailyQuestion()` filters by `gradeIncludes(q.grade, profile.grade)`
  when profile grade is set; if no questions match, fall back honestly
  ("no Grade X questions yet") instead of serving cross-grade items.

### 4.6 Planner / Revision / Analytics
- Tasks, exams, sessions gain optional `grade` stamp on creation
  (from profile at write time — never backfilled silently).
- Analytics: per-grade breakdown only where stamps exist; ungraded items
  shown as "ungraded" bucket, never mislabelled.

## 5. Isolation rule (Phase G tests)

1. Grade 10 selected ⇒ textbook hub shows **zero** books with grade
   `9`/`11`/`12`/`13` outside the demoted "Other grades" group.
2. `gradeIncludes("12-13", 12)` and `(…, 13)` true; `(…, 10)` false.
3. Books with no grade never match any grade.
4. Progress written under a G10 book key is invisible when G12 selected
   (guaranteed by book-keyed progress + grade-filtered rendering).
5. Existing suites (textbook 11-check, core 33, upgrade 23, cloud-safety 13)
   stay green.

## 6. Sequencing

1. **Phase B/C first** (data): verify grades for the 65 no-textbook subjects;
   record verified grade sets in the registry — the UI must not filter on
   unverified grades.
2. Phase D: store helpers + `gradeIncludes` + unit tests.
3. Phase E/F: wire surfaces (hub → library → papers → revision → analytics).
4. Phase G: isolation tests incl. the strict never-cross-grade rule.
5. Reports + browser QA (Grades 9–13) + deploy (`arrowstudy-v52`).
