# ArrowStudy — Complete Textbook Curriculum Implementation

Generated: 2026-12-18 · Machine-readable companion: `reports/textbook-coverage.json`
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
| Subjects with ≥1 extracted textbook | 15 |
| Subjects complete (all identified books extracted) | 3 |
| Subjects partial (some books extracted, more pending) | 12 |
| Subjects pending verification (books identified, extraction/download outstanding) | 37 |
| Subjects with no textbook identified yet | 65 |
| Textbooks identified (edupub + NIE) | 254 |
| Textbooks extracted into the app | 23 |
| Chapters imported | 104 |
| Topics imported | 198 |
| Subtopics imported | 63 |
| Trackable items (leaves) | 314 |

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
| catholicism | OL | 10,11,9 | 0/9 | 0 | 0 | English,Sinhala,Tamil | pending-verification |
| christianity | OL | 10,11,9 | 0/7 | 0 | 0 | Sinhala,Tamil | pending-verification |
| islam-ol | OL | 10,11,9 | 0/7 | 0 | 0 | Sinhala,Tamil | pending-verification |
| sinhala-lang-lit | OL | 10,11,9 | 0/3 | 0 | 0 | Sinhala | pending-verification |
| tamil-lang-lit | OL | 10,11,9 | 0/5 | 0 | 0 | Tamil | pending-verification |
| english-lang | OL | 10,11,9 | 0/6 | 0 | 0 | English | pending-verification |
| mathematics | OL | 10,11,9 | 1/26 | 4 | 6 | English,Sinhala,Tamil | partial |
| history | OL | 10,11,9 | 0/10 | 0 | 0 | English,Sinhala,Tamil | pending-verification |
| science | OL | 10,11,9 | 1/25 | 7 | 28 | English,Sinhala,Tamil | partial |
| business-accounting | OL | 10,11 | 0/6 | 0 | 0 | English,Sinhala,Tamil | pending-verification |
| geography | OL | 10,11,9 | 0/7 | 0 | 0 | English,Tamil | pending-verification |
| civic-education | OL | 10,11,9 | 0/11 | 0 | 0 | English,Sinhala,Tamil | pending-verification |
| entrepreneurship | OL | 10,11 | 1/6 | 3 | 23 | English,Sinhala,Tamil | partial |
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
| apprec-english-lit | OL | 10 | 0/1 | 0 | 0 | English | pending-verification |
| apprec-sinhala-lit | OL | 10 | 0/2 | 0 | 0 | Sinhala | pending-verification |
| apprec-tamil-lit | OL | 10 | 0/3 | 0 | 0 | Tamil | pending-verification |
| apprec-arabic-lit | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| drama-sinhala | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| drama-tamil | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| drama-english | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| ict | OL | 10,11,9 | 0/12 | 0 | 0 | English,Sinhala,Tamil | pending-verification |
| agriculture-food-tech | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| aquatic-bioresources | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| art-crafts | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| home-economics | OL | 10,11 | 0/2 | 0 | 0 | Tamil | pending-verification |
| health-pe | OL | 10,11,9 | 1/10 | 4 | 8 | English,Sinhala,Tamil | partial |
| communication-media | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| design-construction | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| design-mechanical | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| design-electrical | OL | 10,11 | 0/4 | 0 | 0 | Sinhala,Tamil | pending-verification |
| shorthand-sinhala | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| shorthand-tamil | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| shorthand-english | OL | — | 0/0 | 0 | 0 | — | no-textbook-identified |
| combined-mathematics | AL | 12-13 | 1/3 | 5 | 0 | English,Sinhala,Tamil | partial |
| physics | AL | 12 | 1/1 | 14 | 22 | English | complete |
| chemistry | AL | 12,13 | 4/6 | 16 | 59 | English,Sinhala,Tamil | partial |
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
| general-english | AL | 12-13 | 0/1 | 0 | 0 | English | pending-verification |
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

1. **edupub download throughput.** edupub.gov.lk throttles each connection
   to ~6 KB/s and truncates transfers. The 20→60-worker resumable downloader
   (`scripts/download-textbooks-parallel.py`, queue: English → Sinhala →
   Tamil, new syllabus first) continues in the background, but the full
   588-PDF set takes days at server speed. As files land, re-running
   `extract-textbooks2.py` + `generate-textbook-curriculum.py` +
   `node tests/textbook-curriculum.test.js` picks them up with stable keys.
   Currently 36/588 PDFs validated complete.
2. **Legacy-font PDFs.** Many Sinhala/Tamil NIE/edupub PDFs embed non-Unicode
   fonts; extracted text is garbled ASCII. These are marked
   `source-unavailable-legacy-font` / pending rather than imported as
   nonsense. Proper recovery needs OCR (tesseract is not installed in this
   environment) or publisher re-issues.
3. **Flip-book-only A/L books** (27): Physics G13 (en/si/ta), Biology
   Sinhala/Tamil units, Physics Sinhala/Tamil G12 — nie.lk links only to
   fliphtml5 readers. Direct-PDF URL patterns were tested where the pattern
   was known (G12 Physics English); the rest are recorded as
   `direct: false` in the inventory.
4. **65 subjects with no textbook identified yet** — mostly A/L humanities,
   languages, arts and technology-stream subjects, plus O/L second-language
   and oriental subjects. NIE's public indexes were searched; several of
   these subjects' materials exist only as teacher guides/flip-books or
   under stream titles not yet mapped. They appear in the matrix above and
   in `textbook-coverage.json` as `no-textbook-identified` — the UI shows
   the official-syllabus/personal tracking for them with no fake textbook.
5. **PR #17** (24-subject official syllabus expansion) is still open and
   unmerged; production remains at 22 official subjects. Textbook data was
   built to merge cleanly either way (separate files/namespaces).

## 8. Validation

- `node tests/textbook-curriculum.test.js` — **8/8 pass**: every registry
  subject accounted for; no duplicate leaf keys; no empty titles (other than
  printed-number-only chapter labels); counts reconcile with leaf items;
  progress round-trip, invalid-status rejection, official-namespace
  isolation; cloud-merge later-wins for textbook progress without clobbering
  official progress; every pending book carries a reason.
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
