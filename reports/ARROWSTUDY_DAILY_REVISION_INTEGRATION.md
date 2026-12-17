# ArrowStudy — Daily Revision Integration Audit (2026-12-16)

## How eligibility works (unchanged reference rules)
`completedTopicsFor(state, requiredSubject)` collects completed topics from both personal
syllabus topics and officialProgress records whose titles match the question bank’s topics;
`dailyEligibleSubjects` intersects bank subjects with the student’s **selected**
(non-deselected) subjects. Question selection, no-repeat ledger and daily limits are
untouched this release.

## Effect of the new structures
Newly structured subjects (Accounting, Economics, Russian, Music Western, Business Studies,
Dancing Oriental/Bharata) feed the same eligibility path: a topic marked Completed becomes a
candidate for Daily Revision matching by subject + topic keywords, exactly like Physics/
Combined Mathematics/ICT topics. Topics from deselected subjects are excluded even if
completed earlier (unit-tested previously and in the platform test). Un-completing a topic
removes it from eligibility on the next challenge generation because eligibility is computed
from current statuses.

## Verified
- Unit: daily eligibility excludes deselected subjects; smart-daily no-repeat/ledger suites
  pass (upgrade suite).
- Browser: completing an Accounting topic updated subject progress (1%); Daily Revision
  eligibility itself depends on the validated question bank (subjects present in the bank are
  the science/ICT core) — for bank-less subjects the engine returns locked/exhausted states
  honestly rather than inventing questions. No fake questions were generated.
