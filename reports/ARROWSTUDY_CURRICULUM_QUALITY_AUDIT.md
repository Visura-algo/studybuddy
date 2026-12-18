# ArrowStudy — Curriculum Quality Audit (Perfection Pass)

Date: 2026-12-19 · Baseline: `reports/COMPLETE_TEXTBOOK_CURRICULUM_IMPLEMENTATION.md`,
`reports/textbook-coverage.json`, `js/textbook-curriculum.js`, `tests/textbook-curriculum.test.js`.

## Baseline verified before changes

- Registry: **117 subjects** (53 O/L + 64 A/L) in `js/curriculum-data.js`.
- Tests at baseline: textbook 8/8, core 33/33, upgrade 23/23, cloud-safety 13/13.
- Production: PR #17 merged 2026-12-18 (`4212149`), service-worker cache `arrowstudy-v50` live with the first textbook layer (104 chapters). This pass supersedes that data with the expanded extraction below.

## Acquisition results

| Source | Identified | Downloaded & validated | Extracted into app |
| --- | --- | --- | --- |
| edupub.gov.lk (G9–11) | 207 books / 588 PDFs | 566/588 PDFs valid (21 failed = book 249 parts, missing on server; 1 book 1477 has 0 PDFs published) | 40 books |
| nie.lk A/L resource books | 99 books (72 direct + 27 flip-only at inventory) | 72 direct + 4 recovered G13 Physics English = 76 PDFs | 19 book records (multi-volume) |

Downloader bugs found & fixed: executor-variable shadowing in the results
loop; outline-fallback comprehension referencing undefined `i`; extractor
now isolates per-PDF failures (`extraction-error`/incomplete statuses)
instead of aborting the batch.

## Extraction engine improvements

- **Flat contents layouts** added (`toc-flat`): `01 - TITLE … page`,
  `1. Title … page`, and the three-line `number / - TITLE / page` workbook
  layout — each validated by a contents-header requirement and a
  page-presence rule that rejects writers-panel/body pages mimicking lists.
- **Guardrails**: per-language script validation (titles must use the
  book's own script ≥30%), parser-artifact chapter filtering (chapter
  numbers 0 or >40 dropped), duplicate-entry de-duplication, deterministic
  leaf-key de-duplication (`~2` suffixes) for multi-part books that repeat
  printed numbers.
- Extraction by language (edupub): English 32/45 · Tamil 7/90 · Sinhala 1/73
  (see legacy-font blocker). NIE: English complete for inventoried direct
  books; Sinhala partial (Unicode books + PDF-outline chapters); Tamil
  legacy-font pending.

## Legacy-font investigation (Sinhala/Tamil) — evidence, not guesses

- Inspected embedded fonts in edupub Sinhala PDFs (e.g. book 1609):
  subsetted `FMAbabldBold`, `FMAbhayax`, `FMEmanee` (WinAnsiEncoding).
- Extracted the subset font with PyMuPDF and parsed its cmap with
  fontTools: glyph names are the ASCII codepoints/identities themselves
  (`a -> a`, …) — the encoding carries **no semantic Unicode mapping** in
  the file. Deterministic re-decode from the PDF alone is therefore not
  possible without an external FM-encoding table or glyph OCR.
- OCR availability checked: tesseract/easyocr/paddle absent; Windows OCR
  recognises en-US only. `pip install fonttools` was used for the cmap
  inspection above.
- **Decision**: legacy-font titles stay pending (`source-unavailable-legacy-font`
  or `no-toc-in-part` with garbled text detected). Numbering/page structure
  is intact in those PDFs, so a future si/ta OCR pass over contents pages
  only — with page-image spot validation — can complete them without
  re-downloading. No garbled title was ever imported.

## Flip-book recovery

Probe results (legitimate direct URLs on nie.lk only):
- **Found & downloaded**: Physics G13 English Units 5–8, 9, 10, 11
  (`/pdffiles/Physics Resource Book/Grade 13 Physics Unit … en.pdf`) —
  inventory `direct: true`, extracted (4 volumes/chapters book record).
- Analogous `si`/`ta` patterns and Biology `sGr13OM BioResoBook.pdf`-style
  patterns were probed; where the server returns no PDF the entry remains
  `direct: false` (flip-book only). No content was scraped from flip-book
  readers.

## Data integrity results (`node tests/textbook-curriculum.test.js`, 11/11)

- Every registry subject accounted for (extracted / pending / no-book).
- No duplicate leaf keys in any subject; leaf keys deterministic across calls.
- Counts reconcile: 443 chapters / 760 topics / 79 subtopics / 1135 trackable items recomputed from leaves.
- Generator byte-idempotent: re-running `generate-textbook-curriculum.py`
  produces an identical `js/textbook-curriculum.js`.
- Chapter ordering: 1 anomaly corpus-wide — Chemistry G12 English contents
  page itself prints `4.0 Atomic structure` before `2.0/3.0` (source typo,
  preserved faithfully and reported). Anthology section restarts (1…)
  are legitimate printed structure.
- Progress: round-trip, cascade, invalid-status rejection, namespace
  isolation from `officialProgress`, and cloud-merge later-wins all pass.

## Student experience & performance (browser-verified, local + production path)

- Multi-subject live tests: Chemistry A/L (127 checkboxes, cascade tick
  persisted, 7%), Physics A/L incl. new G13 volumes (37 checkboxes),
  Mathematics O/L (92 checkboxes across English/Sinhala/Tamil books),
  pending-only subject (honest “being verified” box, 0 fake items).
- Data file: `js/textbook-curriculum.js` ≈ 440 KB, loaded deferred;
  hub detail renders per-subject subsets only.

## Security review

- Textbook progress is namespaced per subject and stored in the same
  per-user synced state; records carry only status/titles/timestamps —
  never executable content. Imported/generated curriculum data is static
  JSON text assigned to a window global (no `eval`/HTML injection surface
  beyond the existing `esc()` rendering used for official syllabus).
- Cloud merge for `textbookProgress` mirrors the official-progress rule
  (later `updatedAt` per item, local wins ties); one user's keys cannot
  collide with another's because state documents are per-account.

## Outstanding gaps (exact)

1. **Sinhala/Tamil legacy-font edupub books** (~140 identified) — needs
   si/ta OCR engine or Unicode re-issues. Structure/pages are recoverable
   then; titles must not be guessed.
2. **13 English edupub books still `no-toc-in-part`** — contents pages are
   image-only or atypical; needs OCR or manual contents transcription
   against the printed page (not done by guessing).
3. **Flip-book-only A/L**: Physics G13 si/ta, Physics G12 si/ta, Biology
   si/ta unit books.
4. **21 missing PDFs** (edupub book 249 parts) + book 1477 (0 PDFs
   published) — server-side gaps.
5. **65 subjects with no textbook identified** — NIE/edupub indexes searched;
   materials appear to exist only as teacher guides/flip-books or stream
   titles not yet mapped. Shown honestly in-app (no fake textbook box).
6. **Unmapped books**: 3× “Practical & Technical Skills” G9 (no registry
   subject), 1× Tamil G10 title pending cover check.

## Deployment verification

- Branch `feat/textbook-perfection` → PR #18 → merged to `main`
  (`278740b`, 2026-12-18). Service-worker cache bumped to `arrowstudy-v51`.
- GitHub Pages verified live in-browser: `SB_TextbookCurriculum.totals`
  = 443 chapters / 760 topics / 79 subtopics / 196 pending on
  `https://visura-algo.github.io/studybuddy/app.html`, no console errors.
- Production interaction test: demo login → Curriculum Hub (A/L) → Physics →
  37 textbook checkboxes rendered; ticking one persisted and updated the
  Textbook chapters header 0% → 3%.
- Local multi-subject tests on identical code (`localhost:8167`):
  Chemistry A/L (127 items, cascade + persistence), Physics A/L incl. G13
  volumes, Mathematics O/L (92 items; English/Sinhala/Tamil books), and a
  pending-only subject (honest verified-pending box, 0 fake items).
