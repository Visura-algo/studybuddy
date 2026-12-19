# ArrowStudy — Complete Textbook Curriculum Implementation

Generated: 2026-12-19 (perfection pass) · Machine-readable companion: `reports/textbook-coverage.json`
(`node scripts/generate-coverage.js` regenerates both from the live data files.)

## 1. Summary

ArrowStudy now has a **textbook-based tracking layer** built from the actual
contents pages of official Sri Lankan textbooks — Educational Publications
Department books for Grades 9–11 (edupub.gov.lk) and National Institute of
Education resource books for G.C.E. A/L (nie.lk). Textbook chapters/topics/
subtopics are the student-facing checklist in each subject's hub detail, with
tri-state completion (Not Started → In Progress → Completed), per-chapter and
per-book percentages, and progress persisted in the existing synced state
under a separate `textbookProgress` namespace.

The official-syllabus layer (`js/official-syllabus-*.js`, `officialProgress`)
is **unchanged and kept separate**: textbook data is never labelled as the
official syllabus, and neither layer can overwrite the other's records.

Nothing was fabricated. Every imported chapter/topic is text printed in a
real PDF contents page, with its source URL retained. Material that could
not be verified (downloads still in progress, legacy-font PDFs whose text
extracts as garble, flip-book-only publications) is recorded as pending with
a reason — never invented to reach a percentage.

## 2. Totals (live-generated)

| Metric | Count |
| --- | --- |
| Registered subjects audited | 117 |
| Subjects with ≥1 extracted textbook | 23 |
| Subjects complete (all identified books extracted) | 5 |
| Subjects partial (some books extracted, more pending) | 18 |
| Subjects pending verification (books identified, extraction/download outstanding) | 29 |
| Subjects with no textbook identified yet | 65 |
| Textbooks identified (edupub + NIE) | 255 |
| Textbooks extracted into the app | 59 |
| Chapters imported | 443 |
| Topics imported | 760 |
| Subtopics imported | 79 |
| Trackable items (leaves) | 1135 |

Verification of the registry: `js/curriculum-data.js` (`SB_Curriculum.ALL`)
contains **117 subjects** (53 O/L + 64 A/L), confirming the earlier audit.

## 3. Sources and method

1. **Grades 9–11 (edupub.gov.lk):** the full catalogue was enumerated via the
   site's own `SelectSyllabuss.php` → `SelectChapter.php` flow:
   **207 textbook PDFs** (English 45, Sinhala 73, Tamil 90), mapped to
   registry subjects by `scripts/map-textbooks.py` (204/208 book records
   mapped; 3× "Practical & Technical Skills" G9 have no registry subject and
   1× Tamil G10 title is pending cover verification — all recorded, none
   silently dropped).
2. **A/L (nie.lk):** all three "Other Materials" indexes (`showom` English,
   `showom2` Sinhala, `showom3` Tamil) were inventoried into
   `scripts/.cache-textbooks/nie-al-books.json`: **99 books, 72 with direct
   PDF URLs** (all downloaded and validated), 27 flip-book-only
   (online.fliphtml5.com — recorded as such, no PDF fabricated).
3. **Extraction** (`scripts/extract-textbooks2.py`,
   `scripts/extract-nie-al.py`): parses each PDF's own contents pages.
   Layouts handled: numbered chapters (`12.0 …` / `x.y` / `x.y.z`, chemistry),
   `Unit N` headers with page-on-next-line (physics/biology),
   edupub's topics-before-chapter-header ordering (grouped by printed
   numeric prefix), flat title+page contents (ICT), and PDF bookmarks as a
   last resort. Titles must use the book's own script (≥30% Sinhala/Tamil
   block characters); legacy-font garble is rejected and marked
   `source-unavailable-legacy-font`.
4. **Generation** (`scripts/generate-textbook-curriculum.py` →
   `js/textbook-curriculum.js`, global `SB_TextbookCurriculum`): stable book
   keys (`subject__g{grade}__{lang}__{hash8}`), chapters/topics/subtopics with
   printed numbers and page references, source URLs, and a `pending` list
   with reasons for every identified-but-unextracted book. Re-running the
   pipeline is idempotent — leaf keys derive from book key + volume index +
   printed numbers, so progress survives data updates.

## 4. Coverage matrix (all 117 subjects)

`Chapters/Topics` = imported so far. Status: **complete** = every identified
book extracted · **partial** = some extracted, more pending ·
**pending-verification** = books identified, extraction outstanding ·
**no-textbook-identified** = no textbook located yet (see §7).

| Subject | Level | Grades | Books extracted/identified | Chapters | Topics | Languages | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| buddhism | OL | 10,11,9 | 0/3 | 0 | 0 | Sinhala | pending-verification |
| saivanery | OL | 10,11,9 | 0/4 | 0 | 0 | Tamil | pending-verification |
| catholicism | OL | 10,11,9 | 3/9 | 75 | 0 | English,Sinhala,Tamil | partial |
| christianity | OL | 10,11,9 | 0/7 | 0 | 0 | Sinhala,Tamil | pending-verification |
| islam-ol | OL | 10,11,9 | 0/7 | 0 | 0 | Sinhala,Tamil | pending-verification |
| sinhala-lang-lit | OL | 10,11,9 | 0/3 | 0 | 0 | Sinhala | pending-verification |
| tamil-lang-lit | OL | 10,11,9 | 0/5 | 0 | 0 | Tamil | pending-verification |
| english-lang | OL | 10,11,9 | 4/6 | 34 | 304 | English | partial |
| mathematics | OL | 10,11,9 | 10/26 | 65 | 45 | English,Sinhala,Tamil | partial |
| history | OL | 10,11,9 | 3/10 | 24 | 33 | English,Sinhala,Tamil | partial |
| science | OL | 10,11,9 | 9/25 | 68 | 193 | English,Sinhala,Tamil | partial |
| business-accounting | OL | 10,11 | 1/6 | 13 | 0 | English,Sinhala,Tamil | partial |
| geography | OL | 10,11,9 | 2/7 | 15 | 2 | English,Tamil | partial |
| civic-education | OL | 10,11,9 | 0/11 | 0 | 0 | English,Sinhala,Tamil | pending-verification |
| entrepreneurship | OL | 10,11 | 2/6 | 4 | 30 | English,Sinhala,Tamil | partial |
| second-lang-sinhala | OL | 10,11,9 | 0/5 | 0 | 0 | Tamil | pending-verification |
| second-lang-tamil | OL | 10,11,9 | 0/3 | 0 | 0 | Sinhala | pending-verification |
| pali | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| sanskrit | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| french | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| german | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| hindi | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| japanese | OL | 10,11 | 0/2 | 0 | 0 | Sinhala | pending-verification |
| arabic | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| korean | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| chinese | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| russian | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| music-oriental | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| music-western | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| music-carnatic | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| art | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| dancing-oriental | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| dancing-bharata | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| apprec-english-lit | OL | 10 | 1/1 | 26 | 0 | English | complete |
| apprec-sinhala-lit | OL | 10 | 0/2 | 0 | 0 | Sinhala | pending-verification |
| apprec-tamil-lit | OL | 10 | 0/3 | 0 | 0 | Tamil | pending-verification |
| apprec-arabic-lit | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| drama-sinhala | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| drama-tamil | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| drama-english | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| ict | OL | 10,11,9 | 1/12 | 4 | 6 | English,Sinhala,Tamil | partial |
| agriculture-food-tech | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| aquatic-bioresources | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| art-crafts | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| home-economics | OL | 10,11 | 0/2 | 0 | 0 | Tamil | pending-verification |
| health-pe | OL | 10,11,9 | 2/10 | 14 | 14 | English,Sinhala,Tamil | partial |
| communication-media | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| design-construction | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| design-mechanical | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| design-electrical | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| shorthand-sinhala | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| shorthand-tamil | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| shorthand-english | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| combined-mathematics | AL | 12-13 | 1/3 | 5 | 0 | English,Sinhala,Tamil | partial |
| physics | AL | 12,13 | 2/2 | 18 | 22 | English | complete |
| chemistry | AL | 12,13 | 4/6 | 18 | 59 | English,Sinhala,Tamil | partial |
| biology | AL | 12,13 | 2/2 | 14 | 52 | English | complete |
| agricultural-science | AL | 12,12-13,13 | 3/6 | 8 | 0 | English,Sinhala,Tamil | partial |
| higher-mathematics | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| mathematics-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| accounting | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| business-studies | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| economics | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| business-statistics | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| sinhala-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| tamil-al | AL | 12,12-13,13 | 0/3 | 0 | 0 | Tamil | pending-verification |
| english-al | AL | 12-13 | 1/1 | 8 | 0 | English | complete |
| buddhism-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| hinduism-al | AL | 12 | 0/1 | 0 | 0 | Tamil | pending-verification |
| christianity-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| islam-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| buddhist-civilization | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| hindu-civilization | AL | 12 | 0/1 | 0 | 0 | Tamil | pending-verification |
| islamic-civilization | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| christian-civilization | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| greek-roman-civ | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| geography-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| political-science | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| history-sri-lanka | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| history-india | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| history-europe | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| history-modern-world | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| logic-scientific-method | AL | 12-13 | 0/1 | 0 | 0 | Sinhala | pending-verification |
| communication-media-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| home-economics-al | AL | 12 | 0/1 | 0 | 0 | Tamil | pending-verification |
| pali-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| sanskrit-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| arabic-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| malay-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| french-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| german-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| russian-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| hindi-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| chinese-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| japanese-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| korean-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| art-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| music-oriental-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| music-western-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| music-carnatic-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| dancing-indigenous | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| dancing-bharatha-al | AL | 12,13 | 0/2 | 0 | 0 | Tamil | pending-verification |
| drama-sinhala-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| drama-tamil-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| drama-english-al | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| civil-technology | AL | 12 | 1/2 | 1 | 0 | Sinhala,Tamil | partial |
| mechanical-technology | AL | 13 | 0/1 | 0 | 0 | Sinhala | pending-verification |
| electrical-electronic-it | AL | 13 | 0/1 | 0 | 0 | Sinhala | pending-verification |
| food-technology | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| agro-technology | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| bio-resource-technology | AL | 13 | 1/2 | 7 | 0 | Sinhala,Tamil | partial |
| engineering-technology | AL | 12,13 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| bio-systems-technology | AL | 12,12-13,13 | 2/6 | 2 | 0 | Sinhala,Tamil | partial |
| science-for-technology | AL | 12,12-13 | 1/3 | 1 | 0 | Sinhala,Tamil | partial |
| ict-al | AL | 12-13 | 2/3 | 10 | 0 | English,Sinhala,Tamil | partial |
| general-english | AL | 12-13 | 1/1 | 9 | 0 | English | complete |
| common-general-test | AL | — | 0/0 | 0 | 0 | — | no-textbook-identified |

## 5. Audit of the 24 official syllabus structures vs textbooks

The 24 verified NIE syllabus structures remain a separate reference layer.
Textbook contents were compared by subject: where both exist (e.g. Physics,
Chemistry, Biology, ICT A/L; Mathematics, Science, Health & PE, Geography
O/L), textbook chapters broadly follow the same unitisation as the syllabus
but are **not identical** (textbooks add front/back matter sections, merge or
split units, and order topics for teaching). Both layers are therefore shown
in the hub, clearly labelled, and tracked independently. No official
structure was replaced or relabelled.

## 6. App integration & migration safety

- **UI** (`js/app.js`): `textbookHtmlFor()` renders, per subject in hub
  detail: each textbook (title, grade, language, official-source link),
  volumes (multi-part books), expandable chapters with `completed/total • %`,
  topics/subtopics with checkboxes and tri-state buttons, and an honest
  "verification in progress" note when books are pending. A chapter whose
  contents page lists no topics is itself one trackable item — the old
  "0/0 topics" empty state cannot occur for extracted books.
- **Store** (`js/store.js`): `setTextbookProgress`, `textbookItemStatus`,
  `textbookLeafItems`, `textbookBookSummary`, `textbookProgressSummary`,
  mirroring the official-progress API in a separate `textbookProgress`
  namespace. `ensureLearningState` initialises it additively (existing
  states gain `{}`; nothing is reset). Cloud merge treats it exactly like
  `officialProgress` (per-item later-`updatedAt` wins). Existing personal
  topics, XP, history, cards and settings are untouched.
- **Sync/planner/revision compatibility:** progress lives in the same synced
  state document, so it persists across devices via the existing Supabase
  sync. Textbook leaf records store topic/chapter/book titles, making them
  usable by revision-style features the same way official records are.
  (Revision *question generation* still uses only the question bank;
  textbook titles are never turned into invented questions.)
- **Service worker:** cache bumped to `arrowstudy-v50`;
  `js/textbook-curriculum.js` added to precache; loaded after
  `textbook-data.js` (distinct global `SB_TextbookCurriculum` — no clash with
  the pre-existing `SB_Textbooks` library metadata).

## 7. Blockers & remaining work (explicit, not hidden)

1. **edupub downloads — COMPLETE.** The resumable 60-worker downloader
   (`scripts/download-textbooks-parallel.py`, queue: English → Sinhala →
   Tamil, new syllabus first) finished: 507 downloaded + 60 already valid,
   21 failed — all parts of book 249, a missing document on the server.
   **566/588 PDFs validated complete** (PDF magic + `%%EOF` tail + size).
   Two loop-variable bugs found and fixed along the way (executor shadowing;
   outline-fallback index). Extraction is rerunnable idempotently; see
   `reports/ARROWSTUDY_CURRICULUM_QUALITY_AUDIT.md`.
2. **Legacy-font PDFs (Sinhala/Tamil).** edupub/NIE Sinhala books embed
   subsetted legacy FM fonts (proven on inspection: `FMAbabldBold`,
   `FMAbhayax`, `FMEmanee` — cmap glyph names are the ASCII codepoints
   themselves, so no semantic decode is embedded in the file). Extracted
   text is deterministic garble with intact numbering/structure but
   unverifiable titles. No Sinhala/Tamil OCR engine exists in this
   environment (tesseract/easyocr/paddle absent; Windows OCR ships en-US
   only). These are marked `source-unavailable-legacy-font` / pending —
   importing garble as titles would be fabrication. Recovery path: install
   a si/ta OCR engine (e.g. tesseract with `sin`/`tam` data) and re-run
   contents-page OCR with page-image validation, or await Unicode re-issues.
3. **Flip-book-only A/L books — partially resolved.** Direct NIE PDF URLs
   were located and downloaded for **Physics G13 English Units 5–8, 9, 10,
   11** (`Grade 13 Physics Unit … en.pdf` pattern; inventory updated,
   extraction folded in). Remaining flip-only: Physics G13 Sinhala/Tamil,
   Physics G12 Sinhala/Tamil, Biology Sinhala/Tamil units — probes of the
   analogous `si`/`ta` URL patterns are recorded in the quality audit; no
   PDF was assumed or invented where the server did not publish one.
4. **65 subjects with no textbook identified yet** — mostly A/L humanities,
   languages, arts and technology-stream subjects, plus O/L second-language
   and oriental subjects. NIE's public indexes were searched; several of
   these subjects' materials exist only as teacher guides/flip-books or
   under stream titles not yet mapped. They appear in the matrix above and
   in `textbook-coverage.json` as `no-textbook-identified` — the UI shows
   the official-syllabus/personal tracking for them with no fake textbook.
5. **PR #17 merged 2026-12-18** (`4212149`): the 24-subject official syllabus
   expansion plus the first textbook layer (`arrowstudy-v50`) are in
   production. This perfection pass ships via `feat/textbook-perfection`.

## 8. Validation

- `node tests/textbook-curriculum.test.js` — **11/11 pass**: every registry
  subject accounted for; no duplicate leaf keys; no empty titles (other than
  printed-number-only chapter labels); counts reconcile with leaf items;
  progress round-trip, invalid-status rejection, official-namespace
  isolation; cloud-merge later-wins for textbook progress without clobbering
  official progress; every pending book carries a reason; chapter ordering
  anomalies reported (1 known, printed in the Chemistry G12 contents page
  itself); leaf keys deterministic; generator byte-idempotent.
- Regression: `core.test.js` 33/33 · `upgrade.test.js` 23/23 ·
  `cloud-read-safety.test.js` 13/13. `node --check` clean on
  `store.js`, `app.js`, `textbook-curriculum.js`.
- Download validation: PDF magic + `%%EOF` tail checks on every file;
  extraction smoke-checked against real contents-page layouts
  (chemistry/physics/biology/ICT A/L and edupub G10/G11 English) before
  bulk runs.

## 9. How to extend coverage

```
python scripts\download-textbooks-parallel.py   # resumable; safe to re-run
python scripts\extract-textbooks2.py            # edupub G9-11
python scripts\extract-nie-al.py                # NIE A/L (re-run if new PDFs land)
python scripts\generate-textbook-curriculum.py  # -> js/textbook-curriculum.js
node scripts\generate-coverage.js               # -> reports/textbook-coverage.json
node tests\textbook-curriculum.test.js          # gate before any deploy
```

## 10. Update — grade-aware phase (2026-12-19, `feat/grade-aware-system`)

The totals in section 2 reflect the earlier pass and are superseded by the
latest regeneration. Current live numbers (see `textbook-coverage.json` and
`reports/ARROWSTUDY_ZERO_EMPTY_SUBJECTS_REPORT.md`):

| Metric | Count |
| --- | --- |
| Subjects with ≥1 identified textbook | 55 |
| Subjects with ≥1 extracted textbook | 25 |
| Chapters imported | 484 |
| Topics imported | 669 |
| Subjects with no textbook identified yet | 62 (down from 65) |
| NIE inventory records (incl. 15 "Other Materials") | 120 |
| Newly complete subjects | `music-western` (24 ch, G10), `english-al` (8 ch, 12-13) |
New in this phase, layered on top of everything in sections 1–8:

- **Garbage filter** in `extract-nie-al.py` (`garbage_title()` + `quality_filter()`,
  all 3 parse paths): 79 garbage titles removed, 0 real titles lost.
- **Central grade context** (Grades 9–13) wired through hub, textbook library,
  paper hub, daily revision and planner/analytics stamps — full surface table and
  isolation guarantees in `reports/ARROWSTUDY_GRADE_AWARE_SYSTEM_AUDIT.md`.
- `gradeIncludes()` in `js/store.js` is the single grade-matching rule (strict:
  no-verified-grade values match nothing); question bank entries carry verified
  `grade` values; progress keys unchanged — no migration, nothing lost.
- Test gates now: grade-context 22, core 33, upgrade 23, cloud-read-safety 13,
  textbook-curriculum 11 — all green.

