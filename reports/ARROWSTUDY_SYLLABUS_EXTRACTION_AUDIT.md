# ArrowStudy — Syllabus Extraction Audit (2026-12-17)

Pipeline: `scripts/extract-syllabus.py` (PyMuPDF). For each hosted NIE syllabus PDF plus
downloaded NIE documents in `scripts/.cache-docs/`, it extracts competency-level headings
(`unit.topic` and flattened `unit.topic.subtopic` numbering) from the detailed syllabus
section, assembles units/topics in document order, validates, and writes
`js/official-syllabus-imported.js` (merge-if-absent) + `data/syllabus-extraction-status.json`.

## Improvements made in this release
- **Column-filtered fallback:** NIE detailed tables are multi-column
  (Competency | Competency level | Contents). Plain reading-order extraction merges the
  Contents column into blob topics. The extractor now retries with left-column filtering
  (0.52 / 0.42 / 0.34 of page width) when validation reports blob topics or any issue, and
  keeps whichever pass scores best (blob share, then issue count). This fixed Chemistry
  (blob share 0.67 → validated, 14 units / 69 topics — matching the official 14-unit list)
  and Biology (→ validated, 9 units / 110 topics via x.y.z flattening).
- **Join cap:** topic-title continuation joining capped at 3 lines (competency titles wrap
  ≤3 lines; unlimited joining absorbed Contents-column text).
- **Unit headings:** `Unit 2 Title` without colon now recognised (Biology headings).
- **Junk filters:** running headers (“School policies and programs”), front-matter titles,
  and TOC page-range lines rejected as unit titles/topics.
- **Multi-document merge:** when two grade documents exist for one subject, the richer
  structure wins (previously units from two grades were interleaved out of order).

## Results (61 extraction jobs)
- **Validated & imported: 9 subjects** — Accounting (16u/75t), Economics (12u/83t),
  Business Studies (18u/115t), Russian A/L (10u/39t), Western Music A/L (8u/22t),
  Dancing (Oriental) O/L (8u/22t from Grade 11 doc), Dancing (Bharata) O/L (5u/16t),
  Biology A/L (9u/110t), Chemistry A/L (14u/69t).
- **Already present (reference/generated structures retained):** Chinese A/L,
  Communication & Media A/L (+ the 12 generated subjects whose re-extraction is not needed).
- **Issues (documented per document in the status JSON):** 18 docs — mostly
  unit-title-missing on subjects that already have generated structures (no user impact),
  plus Agricultural Science (detailed-section start detected mid-document; topics 1.1–1.5
  fragmented by table layout), German (unit gaps), Geography (teacher-guide layout with
  page-number units), and the 32 downloaded Sinhala/Tamil NIE PDFs, whose text layers use
  legacy non-Unicode fonts / Sinhala headings that the English-pattern extractor cannot
  parse (`no-detailed-section`). These stay in personal-topic mode — nothing fabricated.

## Validation performed
Per-document: sequential topic numbering per unit, unit continuity, title presence,
blob-topic detection (share >220 chars and max length). Browser spot-checks after import:
Accounting (75 items, counts reconcile), Chemistry (69 items, checkbox + tri-state verified
live locally). Extraction is automated from the official PDFs; titles preserve source
wording/order, with known minor imperfections (some unit titles include trailing
competency fragments) recorded here rather than silently cleaned up.
