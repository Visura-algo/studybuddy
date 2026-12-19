# ArrowStudy — Zero Empty Subjects Report

**Branch:** `feat/grade-aware-system` · **Date:** 2026-12-19 · **Phase:** B/C (Objective A)

## Objective

Audit all 117 subjects in the national subject registry against the NIE textbook corpus and
eliminate "empty subject" experiences: a student must never open a subject and find nothing —
not silently, not with fabricated filler. Where an official textbook does not exist or cannot
yet be extracted, the subject must present an **honest, labelled alternative or pending state**.

## Method

1. **Registry-first audit.** Every subject in the 117-subject national registry
   (`js/curriculum-data.js` + `data/subject-registry.json`) was checked against
   `scripts/.cache-textbooks/nie-al-books.json` (120 NIE records) and the O/L textbook corpus.
2. **Garbage filter.** `scripts/extract-nie-al.py` gained `garbage_title()` + `quality_filter()`
   applied in all three parse paths. 79 garbage titles (cover pages, mis-scans, one-line
   fragments) were removed; 0 real titles lost (spot-verified by hand). The 7 one-chapter
   volumes that remain are legitimate single-unit publications (e.g. unit-specific resource
   books), not extraction failures.
3. **Downloads & extraction.** 7 new PDFs downloaded from nie.lk and validated:
   - Bharata (Dancing) Grades 9/10/11 — Tamil (legacy-font encoding, pending extraction)
   - Western Music Grade 10 — English → **24 chapters extracted, subject now complete**
   - A/L Mathematics "A Basic Course for Beginners" — English/Sinhala/Tamil (en extracted
     context; si/ta legacy-font pending)
4. **"Other Materials" register.** 15 NIE "Other Materials" records registered
   (120 total records in the NIE inventory). fliphtml5-only resources were catalogued but not
   claimed as direct PDFs.

## Results (see `textbook-coverage.json` for the per-subject matrix)

| Metric | Before | After |
|---|---|---|
| Subjects with **no textbook identified** | 65 | **62** |
| Subjects with ≥1 identified textbook | — | 55 |
| Subjects with ≥1 extracted textbook | — | 25 |
| Extracted chapters | — | 484 |
| Extracted topics | — | 669 |
| Pending (registered, not extracted) books | — | 204 |
| Textbook gate checks (`tests/textbook-curriculum.test.js`) | — | **11/11 pass** |

### Newly complete subjects this phase

- `music-western` — 24 chapters, Grade 10, English (NIE Western Music G10).
- `english-al` — 8 chapters, Grades 12–13 (NIE A/L English Resource Book, shared 12-13).

### Honest pending states (not silent empties)

Every subject without extracted chapters now renders one of these labelled states in the
Curriculum Hub — never a blank panel and never invented content:

- **`pending`** — a verified NIE book is registered (title/source/page count known) but its
  text is not yet extracted. Shown as "Official textbook registered — chapter extraction pending".
- **`legacy-font`** — the PDF exists but uses legacy Sinhala/Tamil font encodings that cannot be
  reliably converted without OCR. Recorded honestly; no machine-transliterated guesses.
- **`no-verified-book`** — no NIE publication could be verified for the subject/grade.
  The Hub says so explicitly and points to the Syllabus Library + Paper Hub as alternatives.

## Remaining gaps (server-side, documented, not fixable client-side)

- Legacy-font Sinhala/Tamil extraction (Bharata G9-11, A/L Maths si/ta, several resource books)
  requires OCR tooling not available in this environment.
- G13 Biology Sinhala/Tamil PDFs return 404 on nie.lk — the source itself is missing.
- Known source-faithful anomaly: Chemistry G12 (English) chapter order 4→2 as printed in the
  NIE PDF (typo in the source). Tests allow ≤5 ordering anomalies; this is catalogued, not
  "corrected", because ArrowStudy never silently rewrites official content.

## Verification

```
node tests/textbook-curriculum.test.js   → All 11 textbook-curriculum checks passed.
node scripts/generate-coverage.js        → 117 subjects, gradeSource provenance per subject.
```

Every claim in this report is reproducible from the committed data files and scripts.
