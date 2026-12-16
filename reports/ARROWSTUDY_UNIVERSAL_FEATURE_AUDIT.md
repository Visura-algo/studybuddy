# ArrowStudy — Universal Feature Audit (2026-12-16)

One shared subject engine (`hubDetailHtml` + My Syllabus + store progress functions) serves
every registered subject. Verified per feature (117 subjects; content counts from
`scripts/coverage-report.js`, full tables in the coverage reports):

| Feature | Status for every subject |
|---|---|
| Subject dashboard (hub card + detail) | Works — same render path; progress from saved records |
| Topic/subtopic listing | Official topics where verified (12 subjects, 103 topics); otherwise personal-topic mode with honest pending label |
| Topic checkboxes | Works everywhere: official topics (real checkbox synced with tri-state), personal topics (checkbox in Hub + My Syllabus); persists after reload (browser-verified) |
| Notes per topic | Works (per-topic note field + Study Lab notes linked by subject) |
| Confidence / difficult flag | Works (personal topics; same controls in detail view) |
| Progress % + counts | Works (completed/total from records; empty = 0, no division errors) |
| Study-time tracking | Works (session logging by selected subject) |
| Daily revision | Works for subjects with validated question-bank content; other selected subjects return locked/exhausted states honestly; deselected subjects excluded (unit-tested) |
| Quizzes | Works from flashcards of any subject (auto-built); no subject gate |
| Spaced repetition | Works (SRS on flashcards/revision cards for any subject) |
| AI tutor | Offline tutor covers Maths/Bio/Physics/Chemistry/ICT topics + answers from the student's own notes/flashcards for any subject; optional free cloud key for the rest. No subject is presented as officially covered when it is not |
| Textbooks | 6 verified NIE records (5 A/L subjects); every subject/grade shows an honest coverage row (panel verified in browser: 117 rows) |
| Past papers + marking schemes | 2,419 records across 72 catalogue subjects (60 with verified marking URLs); remaining subjects reachable via provider archives — no fabricated records |
| Syllabus library | 59 verified docs across 44 subjects; others labelled pending in hub cards |
| Search & filters | Hub search/categories/streams, Paper Hub faceted filters, library filters — all data-driven |
| Planner | Subject dropdowns list selected subjects only (deselected excluded, old tasks preserved) |
| Mobile/desktop | Same state/logic; layouts verified at 320–1280px |
| Sync | Existing `study_state` JSON sync with per-item merge; no schema changes this release |
| Removal/restoration | Deselect hides + preserves; reactivate restores (browser-verified) |

No subject-specific hardcoded feature screens exist; Mathematics/Physics capabilities are the
shared engine, not exceptions. Features requiring subject-specific verified content degrade
to explicit unavailable/pending states rather than fake content — by design.
