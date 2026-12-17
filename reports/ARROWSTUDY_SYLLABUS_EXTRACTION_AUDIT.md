# ArrowStudy — Syllabus Extraction Audit (2026-12-16)

Pipeline: `scripts/extract-syllabus.py` (PyMuPDF) → `js/official-syllabus-imported.js`
(merge-if-absent over reference/generated structures) + `data/syllabus-extraction-status.json`.

## Method
For each PDF: extract page text in reading order; locate the detailed syllabus section
(explicit “Proposed competencies…” heading, else first dense cluster of plausible
competency-level headings); parse `unit.topic` headings (titles may wrap lines and may lack
a space after the number, e.g. “4.8Details…”, “4.9” alone on a line — both handled); collect
unit titles with detailed-section priority over front-matter/summary candidates; dehyphenate
wrapped titles. Three-level documents (Biology/Chemistry `x.y.z` levels) use a flattening
path preserving `y.z` numbering in titles.

## Validation (per document, all must pass to import)
Sequential unit numbers, sequential topic numbers per unit, unit title present, sane titles
(≥2 real words; no TOC number-list artefacts), no “blob” titles (long-title share/length
guard against column bleed), ≥5 topics. Failures are excluded from import and recorded with
reasons in `data/syllabus-extraction-status.json` — never silently imported.

## Results over 30 documents processed (27 hosted NIE PDFs + 3 downloaded)
- **Imported (validated, new):** Accounting (16 units/75 topics), Economics (12/83),
  Russian (A/L, 10/39), Music Western (8/22), Business Studies (18/115), Dancing Oriental
  O/L (merged Grade 10+11 docs), Dancing Bharata O/L Grade 11 (5/16) — **7 subjects,
  386 topics** in this batch (317 net-new after merge de-duplication with existing structures).
- **Already present (extraction validated, existing structure kept):** Chinese, Communication
  and Media Studies.
- **Downloaded but not imported (layout prevents reliable headings):**
  Biology A/L 2017 (topics found but column bleed produces blob titles; several unit titles
  unparsed), Chemistry A/L 2017 (three-level numbering; blobs), Geography A/L Teacher Guide
  (section numbering conflicts with topic pattern).
- **Hosted but not imported:** 20 documents with unit-title gaps, non-sequential numbering,
  blob titles, or no detectable detailed section under NIE template variants — each recorded
  with its exact issue list in the status JSON.
- Spot-validation: Accounting unit/topic counts reconcile with the PDF’s own Section-6 table
  (e.g. Unit 1 = 3 levels, Unit 4 = 10 levels incl. “4.9” on its own line); sampled titles
  read correctly. Economics Unit 4’s extracted title is imperfect (front-matter heading
  leakage) — a known cosmetic defect in one unit title, topics unaffected.

## Totals after this release
Subjects with verified official structures: **22** (3 reference hand-verified + 12 previously
generated + 7 newly imported). All other subjects remain in personal-topic mode with honest
pending labelling — no topics were invented to fill gaps.
