# ArrowStudy — Progress Calculation Audit (2026-12-17)

Rules (unchanged reference implementation, `officialProgressSummary` /
`subjectProgressSummary` in `js/store.js`):
- Trackable items = leaf topics (subtopics counted instead of parents; parents derive).
- completed % = round(completed ÷ total × 100); remaining = total − completed − in-progress;
  in-progress is never counted as completed. Empty structures return zeros (no ÷0), and the
  UI suppresses 0/0 fractions with an honest “No topics tracked yet”.
- Unit chips use the same completed/total per unit; subject headline prefers the official
  fraction when an official structure exists, personal fraction shown separately — never merged.

Measured checks:
- Accounting browser test: unit 1/3 → 33%; subject 1/75 → 1%; line “1 completed ·
  0 in progress · 74 remaining of 75 items” — reconciles exactly.
- Combined Mathematics reference: 8/67 → 12% headline with personal 0/0 suppressed
  (core test), then personal 1/2 reported separately while headline stays official.
- Upgrade suite asserts sequential numbering + reconciliation across all imported subjects;
  core suite (33 tests) covers official/personal summary splits and merge behaviour.
