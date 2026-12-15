# ArrowStudy — Full Website Audit, Repair & Deployment Report (2026-12-16)

## Audit summary
- **Pages inspected:** index, app (24 routed views), login, register, admin, download, tutor pages, extension popup.
- **Components inspected:** sidebar/mobile nav + More sheet, FAB subject panel, dashboard panels,
  Paper Hub (catalogue + provider archives), Syllabus Library (+ PDF viewer), Textbook Library,
  study/revision/flashcard flows, settings/profile, onboarding, notifications, themes, language switcher.
- **Interactive controls discovered:** 149 unique control signatures across all views (button audit script).
- **Controls individually verified in-browser:** navigation (all 24 routes render), FAB open/add/remove/restore,
  task create/edit/delete, note create/delete, topic checkbox tracking, flashcard flip+grade,
  AI tutor question, theme switch, si/ta language switch, Library save/remove/reload persistence,
  Paper Hub search + combined filters + clear/chips, history back/forward, Esc close, double-submit guard.

## Repairs in this release
1. **Grade 5 eliminated** — removed from Paper Hub levels/descriptions/filters (provider cards + catalogue
   contains A/L and O/L only: 1,380 A/L + 1,039 O/L records). Syllabus Library and Textbook Library
   were already A/L+O/L only and were not modified.
2. **Real paper catalogue** (`scripts/collect-papers.py` → `data/papers-index.json` + `js/papers-data.js`):
   PaperVault sitemap detail pages (2,192; exact PDF + separate marking-scheme URLs from JSON-LD) and
   Past Papers Lanka subject pages (227 records) — **2,419 records, 109 subjects, years 1990–2026,
   Sinhala 968 / Tamil 687 / English 764, 1,150 with verified marking-scheme URLs**, 357 detail pages
   without direct PDF now labelled “Browse Source Archive”. Past Papers Wiki kept link-only (its robots
   explicitly prohibits scraping/bulk extraction); exams.gov.lk unreachable from this environment;
   PaperZone root exposes no paper directories. No URLs were guessed; no PDFs are hosted by ArrowStudy.
3. **Paper Hub search system** (`js/paper-search.js`): token search across subject (en/si/ta), year,
   medium, stream, type, component, source (spec examples verified in unit tests); faceted filters
   (level/stream/subject/year/medium/type/component) populated from real data and combined correctly;
   active-filter chips with individual removal + Clear Filters; sorting (newest/oldest/subject/recent);
   result count = actual matches; renders capped at 60 cards for low-end phones with a “Showing 60 of N” note.
4. **Entire Web search:** distinct action opening `google.com/search?q=<exact user query>` in a new tab,
   clearly labelled separate from the internal catalogue.
5. **Marking-scheme honesty:** catalogue cards show “Open Marking Scheme” only with a verified scheme URL
   (else “Marking scheme unavailable” chip); provider archive cards keep their at-source marking links.
6. **Lazy catalogue load:** the 2 MB `papers-data.js` loads only when Paper Hub first opens (not on every page).
7. SW cache → `arrowstudy-v45`.

## Verification
- Tests: core **33/33** · tutor **1000/1000** · cloud-read safety **13/13** · upgrade **18/18**
  (incl. spec-example searches, combined filters, facets, sorting, marking coverage) · syntax pass.
- Browser: Paper Hub search “2024 Physics English” → 5 exact results with working paper+scheme buttons;
  level+medium combined filters → 4 results with removable chips; Clear Filters restores 2,419;
  all other journeys as listed above; 0 console errors (one expected 404 for `papers-data.js` before
  collection finished is resolved by the lazy loader).
- **Not verified:** live Supabase submissions, pgTAP execution (no test DB), physical Android,
  on-device si/ta visual QA, Lighthouse performance metrics (tool emits A11y/BP/SEO only).

## Deployment
Branch `feat/paper-catalogue` → PR → merged to `main` → GitHub Pages. Exact SHAs and live
verification are in the delivery message accompanying this report. No production migrations applied;
Community remains hard-disabled; Syllabus/Textbook libraries, auth, sync and user data untouched.

## Remaining known issues
Wiki/DoE/PaperZone coverage gaps as above; 357 PaperVault detail pages without direct PDF links are
labelled as archive browsing; catalogue regeneration is manual (`python scripts/collect-papers.py`,
cached/incremental). Heading-order was fixed in the prior pass; contrast + label-name Lighthouse
items remain (P2, documented in ARROWSTUDY_FINAL_REPORT.md).
