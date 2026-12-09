# Curriculum Hub — Verification Audit (2026-12-10)

## Sources used (official)
- Department of Examinations, Sri Lanka — **G.C.E. (O/L) Examination 2025(2026) timetable**
  (doenets.lk, English PDF): 53 subject codes/names.
- Department of Examinations, Sri Lanka — **G.C.E. (A/L) Examination 2026 amended timetable**
  (doenets.lk): subject codes 01–88 as scheduled.
- National Institute of Education (nie.lk) — official syllabus PDFs already preserved in
  `assets/syllabus/` for A/L Combined Mathematics, Physics, ICT (all effective/implemented 2017,
  English medium, retrieved + verified 2026-12-10).

## Method
Downloaded both DoE timetables, extracted subject codes/names, and compared them
name-by-name against `js/curriculum-data.js` (53 O/L + 56 A/L at audit start).
Existing student topic progress is stored on students' own syllabus units, so no
catalogue rename/removal was made; only additions, which cannot disturb progress.

## O/L — result: all 53 catalogue subjects verified by name
Every O/L name in the catalogue appears in the official 2025(2026) timetable:
compulsory (Sinhala/Tamil Language & Literature, English, Mathematics, Science, History,
one Religion), Category I (Business & Accounting Studies, Geography, Civic Education,
Entrepreneurship Studies, Second Languages, Pali…Russian), Category II (aesthetics +
literary appreciation + drama), Category III (ICT, Agriculture & Food Technology, …
Electronic Writing & Shorthand in 3 mediums). Naming variants only (e.g. timetable
“Saivanery”/“Dancing (Indigenous)” vs catalogue “Saivanery”/“Dancing (Oriental)”).

## A/L — result: 56 verified by name; 8 missing subjects ADDED (names only)
Present in the official 2026 timetable but missing from the catalogue — now added
(subject names/codes only; **no topics invented**):
- **07 Mathematics** (`mathematics-al`, streams commerce/arts — assignment approximate)
- **88 Korean** (`korean-al`, arts/languages)
- **14 Civil Technology**, **15 Mechanical Technology**, **16 Electrical, Electronic and
  Information Technology**, **17 Food Technology**, **18 Agro Technology**,
  **19 Bio Resource Technology** (technology stream)

Catalogue total is now **117 subjects (53 O/L + 64 A/L entries)**. A/L subject 25
History is published as one code with four papers (Sri Lanka / India / Europe /
Modern World), which the catalogue already lists as four entries — counted accordingly.
No catalogue A/L subject was found that is absent from the official timetable.

## Verified syllabus documents (topic-level)
| Subject | Document | Version | Source |
|---|---|---|---|
| Combined Mathematics (A/L) | NIE syllabus PDF, 84pp, in Syllabus Library | Effective from 2017 | nie.lk `eALSyl ComMaths.pdf` |
| Physics (A/L) | NIE syllabus PDF, 72pp, in Syllabus Library | Implemented from 2017 | nie.lk `eALSyl Physics.pdf` |
| ICT (A/L) | NIE syllabus PDF, 63pp, in Syllabus Library | Effective from 2017 | nie.lk `eALSyl ICT.pdf` |

## Still pending (honest coverage gaps)
- **Topic/subtopic structures for all other subjects** are NOT verified in-app: the Hub
  displays each student's own syllabus units/topics (entered by the student or seeded in
  demo), correctly labelled with “official syllabus pending” until an admin records a
  verified NIE/DoE document via Admin → Curriculum (`syllabus_documents` workflow).
- Sinhala/Tamil-medium syllabus PDFs for the three verified A/L subjects (English PDFs
  are preserved; other mediums follow the same verified-source rule).
- Stream assignments for newly added subjects are best-effort from the timetable stream
  groupings and should be confirmed against a current DoE stream/subject circular.
- Learning objectives per topic are not stored anywhere yet; question-bank entries cite
  the NIE syllabus topic they align to (see `js/question-bank.js` sources).

## Update — Core subjects & Common stream (2026-12-10, later)
- O/L compulsory entries (11: 5 religions, Sinhala/Tamil language & literature, English,
  Mathematics, History, Science) are now grouped and labelled **Core subjects** in the Hub.
- A/L gained a **Common** stream: General English + Common General Test (available in every
  stream, tagged `common` plus each named stream). Onboarding stream choices now use
  Physical/Biological/Commerce/Arts/Technology/Common, with back-compat for old `science`
  profiles (`subjectsFor` maps legacy `science` → physical ∪ biological).

## Rule going forward
A subject/topic may only be labelled “official/verified” after its NIE or DoE source
document is recorded with version + URL + verification date. Anything else stays
“pending verification” — never invented.
