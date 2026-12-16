# ArrowStudy — National Subject Registry (2026-12-16)

## Sources used
- Department of Examinations (doenets.lk): GCE O/L Examination 2025(2026) timetable and
  GCE O/L Examination 2026 timetable (subject codes 11–94 as printed); DoE “List of Subjects
  and Subject Numbers” (trilingual) for A/L codes, spot-corroborated against DoE A/L
  statistics/timetable documents (codes 01, 02, 07–19, 28, 52–58, 66 observed directly).
- A published mirror of the DoE A/L subject-number list (guruwaraya subject cards sheet)
  used to complete A/L codes 20–88 and Sinhala/Tamil names; every A/L code that could be
  checked against a DoE document matched. Uncorroborated codes are still presented only as
  catalogue metadata (they drive no functional claim beyond identification).

## Registry result (`js/curriculum-data.js`)
Every catalogue entry now carries: stable `id`, `level` (OL/AL), `code` (DoE examination
number), `grades` (O/L [9,10,11], A/L [12,13]), `curriculumVersion: 'current'`, official
English name, and Sinhala/Tamil names where verified (existing entries kept; 57 A/L entries
filled from the DoE-list mirror where previously missing).

- **O/L: 53/53 subjects coded**, codes unique. Structure matches the official timetable:
  Religion 11,12,14,15,16 · Languages/foundation 21,22,31,32,33,34 · Category II 40–52 ·
  Category I 60–75 · Category III 80,81,82,84,85,86,87,88,89,90,92,93,94 (incl. Electronic
  Writing & Shorthand 92–94). Our 53 names match the official list one-for-one.
- **A/L: 63/64 entries coded**, codes unique. The one exception is our catalogue entry
  “History of Sri Lanka”, which has no standalone DoE code: the official history subjects are
  the Sri-Lanka-combined components 25A (with India), 25B (with Europe), 25C (with Modern
  World) — all three present and coded. The standalone entry is retained (existing students
  may have selected it; deleting it would orphan their data) with `code: null`, documented
  here and in the data file.
- **Curriculum versions:** only the current (in-force for 2025/2026 examinations) version is
  encoded. No incoming-reform effective years were published in the sources checked, so none
  are claimed; syllabus documents keep their own printed version/year metadata
  (e.g. “Implemented from 2017”). Historical versions remain represented through the Paper Hub
  year range (1990–2026) and archived syllabus PDFs.

Registry verification status is exposed as `SB_Curriculum.verification.status =
'verified-names-codes-2026'` with the source note in-code. Automated checks (upgrade suite):
53 O/L codes 2-digit and unique, 63 A/L codes unique, grades arrays correct,
`history-sri-lanka.code === null`, Combined Mathematics = 10, Shorthand (English) = 94.
