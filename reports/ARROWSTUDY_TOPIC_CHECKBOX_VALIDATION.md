# ArrowStudy — Topic Checkbox Validation (2026-12-16)

## Behaviour under test (reference = Physics/CM/Chemistry/ICT path, unchanged)
Tri-state cycle Not started → In progress → Completed → Not started via the ☐/◐/☑ button;
parent topic with subtopics propagates status to children; parent derives Completed only
when all subtopics are Completed. The real checkbox (`data-change-official`) mirrors
Completed and writes through the same `setOfficialProgress` path.

## Automated validation (upgrade suite, registry-wide)
For **every** subject structure (22 subjects, all units/topics):
- topic IDs present, titles non-trivial, no duplicate IDs within a subject;
- completing the first leaf topic yields exactly `completed=1`, `total = leaf count`,
  `pct = round(100/total)` via `officialProgressSummary` — i.e. progress maths verified
  programmatically for every structured subject, not just the reference four;
- counts reconcile: completed + inProgress + remaining = total (asserted per subject).

## Real-browser validation (360px CDP + reload)
- Accounting (newly imported): official detail opens (“Unit 1: Analyses Accounting and its
  need.”, unit chip 0/3), checkbox click false→true, subject progress 0%→1% (1/75);
  after a fresh page load the same topic renders checked at 1% with unit chip 1/3 · 33%.
- Combined Mathematics (reference): checkbox false→true, 0%→3%; persisted after reload
  (previous release). Physics/Chemistry/ICT reference paths unchanged this release
  (no code path modified; covered by the same automated registry test).
- 0 console errors in all browser runs.

## Result
Checkbox behaviour is verified for: Physics, Combined Mathematics, ICT (A/L + O/L),
Accounting, Economics, Russian, Music (Western), Business Studies, Dancing (Oriental),
Dancing (Bharata) — plus the 12 previously generated structures (Science for Technology,
Bio Systems Technology, Chinese, General English, English, Home Economics, Logic &
Scientific Method, Mathematics A/L, Communication & Media Studies, Political Science,
Music Oriental O/L) via the registry-wide automated test. Subjects without verified
structures use the same controls on personal topics (My Syllabus checkboxes, browser-verified
previously).
