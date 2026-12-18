# ArrowStudy — Topic Checkbox Validation (2026-12-17)

Reference behaviour (unchanged): tri-state button ☐ Not Started → ◐ In progress →
☑ Completed → cycles to Not Started; a real checkbox mirrors Completed; both write via
`setOfficialProgress`. Parent topics with subtopics propagate on cycle and derive status
from children. Every trackable topic is independent (stable item keys).

## Automated coverage (upgrade suite, 23 tests)
- Imported structures are merge-safe (never overwrite reference keys), topic numbering is
  sequential per unit in every imported subject, and progress reconciles
  (completed + in-progress + remaining = total; leaf counting, no double count).
- Registry-wide: all 117 subjects resolve an identity; 24 have official structures whose
  topics all render through the same checkbox path; the other 93 expose the identical
  personal-topic checkboxes.

## Browser verification (actual clicks, screenshots reviewed)
- **Accounting** (newly imported): add subject → open detail (0/75) → tri-state cycles
  Not Started → In Progress → Completed; checkbox follows; unit chip 1/3 · 33%;
  subject 1/75 · 1%; counts line “1 completed · 0 in progress · 74 remaining of 75” ✓.
- **Chemistry** (newly imported this release): official detail renders (0/69 items);
  checkbox toggles and persists across reload in the same browser profile ✓.
- **Combined Mathematics** (reference, regression): previously verified — checkbox
  false→true, progress 3%, persists after reload, deselect/reactivate preserves topics ✓.
- Mobile (360px): topic rows, checkboxes and status chips reflow without horizontal
  overflow (0 offenders in the 24-view audit); desktop rendering unchanged.

No console errors in any of the above sessions.
