# ArrowStudy — Final Release Audit (2026-12-16)

Consolidated release covering: Paper Hub catalogue (PR #11), Blender 3D dragon (PR #12),
mobile experience (PR #13), and this platform-unification release (zero auto-assigned
subjects, unified subject engine checkboxes, mobile background artwork).

## Major work completed this release
- **Zero core/default subjects:** new accounts start with no subjects; legacy auto-assigned
  subjects are flagged for student confirmation (never silently kept as "chosen", never
  deleted); O/L onboarding no longer preselects; `compulsory` category renamed `foundation`
  (organising label only); "Core subject(s)" UI text removed. See
  `ARROWSTUDY_CURRICULUM_HUB_AUDIT.md`.
- **Unified subject engine:** every one of the 117 catalogue subjects (53 O/L + 64 A/L) uses
  the same detail view — official topics where verified (12 subjects / 103 topics) now with
  real checkboxes synced to the tri-state tracker, personal topics with checkboxes/notes/
  confidence, identical progress maths. Deselected subjects hidden from dashboard, mobile
  home, planner choices, revision eligibility and dropdowns; progress preserved on re-add.
- **Mobile background artwork:** original 720×1280 WebP (`assets/images/mobile-bg.webp`,
  11,822 bytes, generated procedurally with PIL — navy nebula + starfield, quiet darker band,
  no embedded text/logos) applied only ≤820px under a gradient scrim with CSS colour fallback.
  Desktop hero artwork unchanged. Verified visually at 360px (subtle backdrop, text readable).
- No Grade 5 content; Paper Hub catalogue, Syllabus/Textbook libraries, auth and sync
  architecture untouched (SW cache → `arrowstudy-v48`).

## Tests performed
- `tests/upgrade.test.js` **21/21** (incl. platform test: zero defaults, confirmation flag,
  foundation category, deselected-excluded-from-revision, mobile bg asset/CSS, dragon GLB
  parse, mobile nav/home wiring)
- `tests/core.test.js` **33/33** · `tests/tutor-coverage.js` **1000/1000** ·
  `tests/cloud-read-safety.test.js` **13/13** · JS syntax checks pass.
- Browser scenarios (360px + reload): add subject in Curriculum Hub → official checkbox
  toggles and progress updates → persists after reload → deselect archives (progress kept) →
  reactivate restores. Mobile audit: 24 views at 360px, 0 content offenders; 320/430/600/768/
  1280px screenshots reviewed; Sinhala dashboard fits. Full mobile detail in
  `ARROWSTUDY_MOBILE_UPGRADE.md`; dragon detail in `ARROWSTUDY_DRAGON_UPGRADE.md`.
- Buttons: bottom-nav tabs, More sheet, Quick Access, Continue Learning, Daily card, hub
  add/open, official + personal checkboxes, deselect/reactivate, clear-selection — each
  click-through verified to its correct destination/state change; no duplicate actions found.

## Known issues / honest limits
- Only 12 of 117 subjects have verified official topic structures in-app; the rest use the
  identical personal-topic engine (no topics invented). Official structures are added as
  verified NIE/DoE sources are recorded.
- Legacy accounts keep their existing subjects until the student confirms/deselects them
  (by design — data preservation over silent removal).
- A/L profile keeps the verified "exactly three mains" exam rule; additional subjects can
  still be added via the Curriculum Hub at any time.
- No physical-device testing; mobile verification used Edge device emulation at six widths.
  Supabase pgTAP suites remain unexecuted (no staging project available) — unchanged from
  prior releases; no production migrations applied.

## Deployment
Branch `feat/platform-unified` → PR → merge to `main` → GitHub Pages. Commit SHA, build
status and live-verification results are recorded in the delivery message for this release.

## Addendum — National Curriculum release (2026-12-16, same day)
- **Registry:** all 117 subjects now carry DoE examination codes (O/L 53/53 verified against
  DoE timetables; A/L 63/64 against the DoE subject-number list — “History of Sri Lanka” has
  no standalone code, components are 25A/25B/25C), grade coverage (O/L 9–11, A/L 12–13) and
  `curriculumVersion: 'current'`. No reform years are claimed (none verified in sources).
  57 A/L Sinhala/Tamil names filled from the DoE-list mirror where missing.
  See `ARROWSTUDY_NATIONAL_SUBJECT_REGISTRY.md`.
- **Coverage (generated, `scripts/coverage-report.js`):** textbooks 6 verified records
  covering 5 A/L subjects (0 O/L books yet — honestly labelled); syllabus docs 59 covering
  44 subjects; official topic structures 12 subjects/103 topics; papers 2,419 across 72
  catalogue subjects (60 with marking schemes). Textbook Library now shows a per-subject,
  per-grade coverage panel (117 rows, browser-verified) with “Not yet available” where no
  verified NIE record exists. See the four generated coverage reports.
- **Tests:** upgrade **22/22** (new national-registry test), core **33/33**, tutor
  **1000/1000**, cloud-safety **13/13**. No schema/RLS changes; see
  `ARROWSTUDY_SECURITY_AND_DATA_INTEGRITY.md`.
