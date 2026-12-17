# ArrowStudy — Daily Revision Integration Audit (2026-12-17)

Rules (unchanged): a topic becomes Daily-Revision-eligible only when **Completed**;
`completedTopicsFor` reads completed official topics by stable item keys for the student's
selected (non-deselected) subjects; question selection keeps existing no-repeat ledger,
daily limits and locking behaviour.

Verified:
- Unit tests: deselected subjects are excluded from `dailyEligibleSubjects`; exhaustion and
  no-repeat behaviour across days (upgrade suite, smart-daily tests); revision flashcard
  generation from incorrect answers with subject resolution by stable subject record.
- Newly imported subjects (Accounting, Chemistry, Biology, Economics, Business Studies,
  Russian, Western Music, Oriental/Bharata Dancing) flow through the same eligibility path:
  marking a topic Completed makes it eligible under the existing rules with question-bank
  matching by subject/topic keywords. Subjects without validated bank questions return the
  existing honest locked/exhausted states — no fabricated questions are generated.
- Un-completing a topic (cycle back to Not Started, or unchecking) removes it from
  completed eligibility on next calculation; revision history/assignments are never erased
  by subject deselection or curriculum changes.
