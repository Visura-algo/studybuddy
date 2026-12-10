# StudyBuddy — Cosmic Redesign Report

- **Deployed commit (site code):** `fcc6db1` (GitHub Pages `main`)
- **Previous deployed commit:** `fa98a43`
- **Scope:** Phases 1–4 of the Cosmic master plan (audit → design system →
  theme + page consistency → regression tests). Android phases are reported
  in the ANDROID_*.md documents.

## Phase 1 — Audit findings

### Curriculum Hub progress defect (screenshot: 0% header, 0/0 personal, 12% official, 8 completed)

Root cause found in `js/app.js`:

- `hubCardsHtml()` computed each subject card's percentage **only from
  personal topics** (`state.syllabus` units for that personal subject). A
  student who tracks the official NIE checklist but has added no personal
  topics therefore saw `0% · 0/0 topics`.
- `hubDetailHtml()` repeated the same personal-only percentage in the detail
  header chip, next to the correct official summary rendered below it by
  `officialHtmlFor()` (which showed the real 12% / 8 items).
- The dashboard “My Learning Progress” subject rows had the same
  personal-only flaw.

The underlying data was always correct: official progress lives in
`state.officialProgress[subjectKey][itemKey]`
(`officialProgressSummary`), personal topics in `state.syllabus`
(`topicStatus`/`personalProgressFor`). Nothing was lost or miscounted in
storage — only the **display headline** chose the wrong source.

### Fix (display-only; no student data changed)

New pure helper in `js/store.js`:
`subjectProgressSummary(state, subjectKey, structSubject, personalSubjectId)`
returns official and personal summaries **separately**, plus a headline rule:
the official summary is the headline whenever a verified official structure
exists for that subject; personal topics are shown alongside (and never as a
misleading `0/0` when there are none). Wired into:

- Curriculum Hub subject cards (headline = official % + counts, personal
  line only when personal topics exist),
- Hub detail header (official % in the chip; subline distinguishes
  official items vs personal topics),
- Dashboard “My Learning Progress” rows and overall figure (falls back to
  aggregated official totals when the student has zero personal topics).

Regression test added (`hub progress fix: official headline shown, personal
0/0 suppressed…`) reproducing the exact screenshot numbers (8/67 = 12%).

### Daily Revision audit

Question selection, subject labels, answer validation, hints, XP
(10/7/0 + 15 bonus, max 45), persistence and sync were re-reviewed against
`js/store.js`, the server RPCs and the previous 200-check live run
(197/200, failures only from the stale Netlify build). **No defect found;
no validated answers or XP rules were changed.**

## Phase 2 — Cosmic design system

See `COSMIC_DESIGN_SYSTEM.md`: exact palette tokens, static starfield/nebula
layers, orbital accents, reduced-motion support. Light/Dark/System preserved;
Cosmic is a fourth persisted choice (sidebar ✨ button, Settings select,
EN/SI/TA labels via i18n `cosmic` key).

## Phase 3 — Page consistency

The redesign is token-driven (`styles.css`), so every page — Dashboard
welcome band, Curriculum Hub cards, My Syllabus, Daily Revision cards,
Syllabus/Textbook Libraries and PDF viewer surfaces, AI Tutor, Pet
Companion, Achievements — restyles consistently under Cosmic with **no
per-page code changes and no feature changes**. Page-specific cosmic touches
are limited to the dashboard hero nebula gradient and the shared starfield.
PDF viewing, document links and all routes are unchanged.

## Phase 4 — Regression results (this commit)

- `node tests/core.test.js` → **30/30 passed** (28 previous + Hub-progress
  regression + widget-snapshot safety test).
- `node tests/tutor-coverage.js` → **1000/1000**.
- `node --check` on `js/app.js`, `js/store.js`, `mobile/scripts/prepare-www.js` → OK.
- Live GitHub Pages verification after deploy: see `ANDROID_TEST_REPORT.md`
  §Web.

## Changed files (site)

`styles.css` (Cosmic tokens/starfield/reduced-motion), `js/store.js`
(`personalProgressSummary` helpers + `buildWidgetSnapshot` + settings
default), `js/app.js` (Hub/dashboard headline wiring, settings widget
controls, Android bridge), `js/i18n.js` (`cosmic` labels), `app.html`
(theme pre-paint + sidebar button), `index.html` (Android nav/footer
links), `sw.js` (cache v30), `download/index.html` (new), `tests/core.test.js`
(+2 tests), `.gitignore` (www staging + keystore guards), plus the
`mobile/android/**` native project (see ANDROID_ARCHITECTURE.md).

## Preserved

All accounts, profiles, progress, sync, XP (server RPCs), question bank,
libraries, pet, achievements, themes and routes. No migrations. No data
rewrites — the Hub fix is presentation-only.
