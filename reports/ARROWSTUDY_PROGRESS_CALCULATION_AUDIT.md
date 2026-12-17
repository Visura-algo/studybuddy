# ArrowStudy — Progress Calculation Audit (2026-12-16)

## Formula (existing reference rules, unchanged)
- Trackable items = leaf topics (a topic with subtopics counts its subtopics, not itself).
- Completed / In progress / Remaining are counted from `officialProgress` leaf statuses;
  parent status is derived (all subtopics completed ⇒ parent completed; mixed ⇒ in progress).
- Subject % = round(completed ÷ total × 100); unit % likewise per unit; total = 0 ⇒ 0%
  with “No topics tracked yet” UI (no division by zero, no 0/0 fractions shown).

## Verification
- Registry-wide automated test (upgrade suite): for all 22 structured subjects, completing
  one leaf yields completed=1 and pct=round(100/total), and
  completed + inProgress + remaining = total. Reference subjects (Physics 18 topics/11 units,
  Combined Mathematics 40 topics, ICT A/L 21 topics) included.
- Browser: Accounting detail — unit chip “0/3 · 0%” → after one completion “1/3 · 33%” and
  subject chip 1% (1/75), identical after reload. Combined Mathematics reference: 0%→3%
  after one completion (1/40 ≈ 3%), persisted.
- Dashboard/mobile-home overall % uses the same summaries (`subjectProgressSummary`
  headline = official when available, else personal) — no second formula anywhere.

## Known cosmetic defect
Economics Unit 4’s extracted title retained a front-matter fragment
(“Objectives of the syllabus …”). Counts/percentages are unaffected; recorded in the
Extraction Audit for a future data cleanup pass.
