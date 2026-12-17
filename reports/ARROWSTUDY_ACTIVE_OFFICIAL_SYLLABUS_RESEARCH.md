# ArrowStudy — Active Official Syllabus Research (2026-12-16)

## Sources investigated
- **nie.lk (National Institute of Education)** — primary source. Syllabus PDFs under
  `/pdffiles/tg/` (e.g. `eALSyl%20Logic.pdf`, `AL_Syl%20Biology2017.pdf`,
  `AL_Syl%20Chemistry.pdf`, `AL_Syl%20Physics.pdf`) and `/pdffiles/other/`.
- **doenets.lk (Department of Examinations)** — subject-number list and examination
  timetables (used for the registry codes in the previous release).
- **guruwaraya.lk** — used only for discovery (its published sheet mirrors the DoE A/L
  subject-number list); documents were then taken from nie.lk originals, not the mirror.
- e-Thaksalawa / MOE / EPD portals were checked via search; no additional syllabus PDFs
  beyond NIE were obtained from them in this pass.

## Documents downloaded this pass (stored in `scripts/.cache-docs/`, git-ignored; extracted
## structures committed as data, PDFs remain at their official URLs)
| Subject | Document | Source URL | Outcome |
|---|---|---|---|
| Chemistry (A/L) | `AL_Syl Chemistry.pdf` (2017) | nie.lk/pdffiles/tg/ | Downloaded (575 KB); extraction attempted — 3-level numbering + column bleed → **pending** (see Extraction Audit) |
| Biology (A/L) | `AL_Syl Biology2017.pdf` | nie.lk/pdffiles/tg/ | Downloaded (722 KB, bare domain; www host returned 503); extraction attempted — blob titles → **pending** |
| Geography (A/L) | Grade 12 Teacher Guide | nie.lk/pdffiles/tg/eGr12TG%20Geography.pdf | Downloaded (11.6 MB); teacher-guide layout conflicts with topic pattern → **pending** |
| Engineering Technology (A/L) | Sinhala `sALSyl EngTec.pdf`, Tamil `tALSyl EngTec.pdf` | nie.lk/pdffiles/tg/ | Both downloaded (583 KB / 675 KB). **Not imported**: no English-medium PDF found (404 on all English patterns tried); the single-language engine cannot mix mediums. Recorded as available-but-not-imported |
| Sinhala, Tamil, Buddhism, History (A/L English patterns) | `eALSyl%20<Subject>.pdf` guesses | nie.lk | 404 — no English syllabus PDF at those paths; Sinhala editions already recorded (link-only) in the Syllabus Library |

## Per-subject research summary
- **Imported & verified this pass:** Accounting, Economics, Russian, Music (Western),
  Business Studies, Dancing (Oriental) O/L, Dancing (Bharatha) O/L — from the 27 previously
  hosted NIE PDFs, extracted and validated (see Extraction Audit).
- **Already present & validated against fresh extraction:** Chinese, Communication and
  Media Studies (existing generated structures kept).
- **Downloaded, extraction pending:** Biology, Chemistry, Geography (above).
- **Searched, no accessible English official PDF located:** Engineering Technology (Sinhala
  + Tamil PDFs exist on nie.lk; English not found), Sinhala, Tamil, Buddhism, History
  (English pattern 404s; Sinhala editions exist as link-only library records).
- **Not yet attempted for download this pass:** the remaining ~70 catalogue subjects without
  hosted PDFs — their NIE pattern searches are queued in the source register
  (`data/syllabus-extraction-status.json` + Syllabus Library records document what exists).
  They remain in personal-topic mode with honest pending labels.

## Totals
Subjects researched this pass: 30 documents processed (27 hosted + 3 site searches batches).
Official documents downloaded: Biology, Chemistry, Geography TG, Engineering Technology
(Sinhala + Tamil) = 5 PDFs. Syllabuses implemented from extraction: 7 new subjects
(Accounting, Economics, Russian, Music Western, Business Studies, Dancing Oriental,
Dancing Bharata) joining 15 pre-existing structures = **22 subjects** with verified
official topic structures. Subjects still awaiting a verifiable document/extraction:
**95 catalogue subjects** (personal-topic mode, honestly labelled).
