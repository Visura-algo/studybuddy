# StudyBuddy Simplification — before/after plan

## Before (inspected 2026-12-12, local `main` @ b0f1e90)
- Sidebar: **19 items** in 2 undifferentiated groups ("Main" 6 + "More" 13),
  long labels (Curriculum Hub, Syllabus Library, Daily Revision, Pet Companion…).
- Mobile bottom nav: 6 items, but the *wrong* 6 (Home, Curriculum Hub, My Syllabus,
  Syllabus Library, Daily Revision, Pet) — planner/revision/tutor unreachable in one tap.
- Dashboard: welcome hero + 4 big overview cards + a separate "My Learning Progress"
  panel duplicating the overview % + 8 more panels (study chart+log form, today's
  focus, deadlines, subject rings, quick actions, pet, daily revision, achievements,
  quote). No single "what next" answer; the next useful action is buried in Today's Focus.
- Sidebar also carries a redundant AI Tutor promo card duplicating the nav item.

## After (scope implemented in this mission)
Same colours/typography/branding/themes. No routes, schemas, sync, auth or data changed.
All 17 existing views (`dashboard, tasks, syllabus, notes, tutor, exams, mistakes,
revision, analytics, settings, focus, curriculum, syllabusLibrary, daily, pet,
textbooks, achievements`) remain reachable at the same `data-nav` routes.

1. **Navigation — 6 areas everywhere (desktop + mobile)**
   `Home · Study · Planner · Revision · AI Tutor · Progress`.
   Study/Planner/Revision/Progress are thin hub pages of big tappable cards that link
   to the existing views (unchanged). Badges move to the area item (Planner =
   overdue tasks; Revision = due cards + open mistakes). A sub-view (e.g. Syllabus)
   highlights its parent area. Settings stays in the profile menu + Progress hub.
   The redundant sidebar AI promo card is removed (AI Tutor is now top-level).
2. **Dashboard — answer "what next?" first**
   - One prominent **Next up** panel: greeting + the single most urgent useful action
     (overdue/due-today task → flashcards due → continue current topic → daily
     challenge → pick up syllabus), computed from existing state/analytics only.
   - **Today** panel: due/overdue tasks (max 4, existing tick-off behaviour).
   - **Progress strip**: one compact line (overall %, streak, hours, XP level)
     replacing the 4 overview cards + duplicating learning panel (detail kept below).
   - Area quick-links row (5 areas).
   - Everything else (learning progress, weekly chart + log-session form, today's
     focus, deadlines, subject rings, quick tools, pet, daily revision,
     achievements, quote) preserved verbatim inside a collapsed
     "Study activity, subjects & more" `<details>` — nothing deleted.
3. **Visual simplification (CSS only, existing tokens)**: flatter next-up/today
   panels, one spacing rhythm, hub cards reuse existing panel/button styles,
   mobile bottom nav = the same 6 areas with short labels, no new animations.

## Data protection
`js/store.js`, `supabase/`, sync, auth, Android bridge untouched. Only
`js/app.js` (nav + 2 hub renderers + dashboard top), `js/i18n.js` (new labels,
en/si/ta), `styles.css` (new classes + mobile nav), `app.html` (remove AI promo card).
Existing `data-nav` deep links (notifications, widgets, dashboard buttons) unchanged.

## Verification (actual, see report at the end)
`npm test` (core + tutor coverage), JS syntax check, local HTTP serve + headless
browser pass over dashboard/hubs/auth-gate at desktop & mobile widths, route &
badge checks in the DOM. No deploy, no commit/push.

---

# Implementation report — HISTORICAL record of the first implementation (2026-12-12)

> The sections below describe the first implementation pass as it stood on
> 2026-12-12, when the work was **working-tree only — not yet committed or pushed**.
> Those status statements are historical and no longer current. For the current
> state of the pushed review branch, see **Current status** at the end of this file
> (and the review-fix notes that follow it).

## Changed files (4 modified + this plan/report; nothing else)
| File | Change |
|---|---|
| `app.html` (−5 lines) | Removed redundant sidebar AI-Tutor promo card (AI Tutor is now a nav area; guarded JS reference kept harmless). |
| `js/app.js` (~153 lines touched) | NAV_GROUPS → 6 areas; `VIEW_AREA` parent-highlight map; area badges (Planner=overdue, Revision=due cards+open mistakes); mobile nav = same 6 NAV_ITEMS; 4 hub renderers (`vStudyHub/vPlannerHub/vRevisionHub/vProgressHub` + `hubCard/hubPage`); titles/subtitles for hubs; dashboard: Next-up computation + Today panel + progress strip + area row, previous panels preserved inside collapsed `<details class="dash-more">`. No store/sync/auth/Android code touched. |
| `js/i18n.js` (+21) | New labels en/si/ta: `areaStudy/areaPlanner/areaRevision/areaProgress`, `nextUp`, `todayHeading`, `nothingDue`, `flashcards`, `moreDetails`, 4 hub subtitles. Missing-key fallback already existed. |
| `styles.css` (+29) | `.next-up/.next-eyebrow/.next-stats`, `.area-row`, `.dash-more`, `.hub-links/.hub-link`, mobile-nav sizing (52px items). Existing tokens only. |
| `SIMPLIFICATION_PLAN.md` (new) | This plan + report. |

Untouched (pre-existing untracked ATLAS_* / audit files were already there before this mission).

## What a student now sees
- **Everywhere:** Home · Study · Planner · Revision · AI Tutor · Progress (desktop
  sidebar and phone bottom bar are the *same* six; phone previously had a different set).
- **Home:** greeting + one Next-up action (due task → due flashcards → current topic →
  daily challenge → syllabus), Today panel (≤4 due tasks, tick-off works), one-line
  progress (%, streak, hours, XP·level), area chips, then everything else collapsed
  under "Study activity, subjects & more" (learning progress, weekly chart + log-session,
  subjects, pet, achievements, quote — all preserved).
- **Study hub:** My Syllabus, Curriculum Hub, Syllabus Library, Textbooks, Study Lab, Resource Library.
- **Planner hub:** My Tasks, Calendar, Exams, Focus Centre.
- **Revision hub:** Flashcards, Daily Revision, Mistake Bank. (Review fix: Exams had a
  duplicate card here; it now lives only in Planner — exam *dates* belong with
  scheduling. The `exams` route itself is unchanged and still linked from Planner.)
- **Progress hub:** Analytics, Achievements, Pet Companion, Settings.

## Tests actually performed
1. `node --check js/app.js` and `js/i18n.js` — pass (one paren bug in a new hub was
   caught by this and fixed before proceeding).
2. `node tests/core.test.js` — **33/33 passed**; `node tests/tutor-coverage.js` — **1000/1000**.
3. Browser (local `python -m http.server 8137`, in-app Chromium), zero console errors throughout:
   - Auth gate → demo login → app (unchanged flow).
   - Dashboard: Next-up showed the due-today demo task ("Finish trigonometry worksheet");
     Today panel listed both due tasks; strip showed 42% / 5-day streak / 3h / Lv 1.
     `<details>` starts closed and still contains the log-session form.
   - Sidebar = 6 areas with Revision badge "4" (3 due cards + 1 open mistake);
     mobile nav DOM = same 6.
   - Click-through: Study→My Syllabus (parent area highlighted), Planner→Calendar,
     Revision→Flashcards, Progress→Pet, AI Tutor — all render existing views.
   - Route sweep: programmatically invoked every pre-existing `data-nav` route
     (curriculum, syllabusLibrary, textbooks, notes, daily, mistakes, exams, focus,
     analytics, achievements, settings, dashboard) — all rendered non-empty with the
     correct parent area highlighted.
   - Mobile: 390px iframe viewport — sidebar hidden, bottom nav `display:flex`, six
     52px items (AI Tutor 65px), total fits 375px with no horizontal scroll, restored
     session landed on simplified Home.
   - Data preservation: ticking a task on Home persisted to the existing
     `sb_state_v1_demo@studybuddy.local` key (done 1→2; 4 tasks / 5 subjects / 6 cards intact).
   - Logout returns to the auth gate.
4. Desktop screenshot taken and visually inspected (identity/theme unchanged).

## Not tested / limitations (honest)
- No real Supabase/cloud login (demo-local only; sync code untouched, `git diff` shows
  no `js/store.js`/`supabase/` changes) and no physical Android device (bridge untouched).
- Embedded browser window could not be resized, so mobile was verified via a 390px
  iframe (real media queries apply) rather than a device.
- English UI exercised; si/ta labels added with the existing fallback, not visually QA'd.
- Existing test suite covers store logic, not DOM rendering — DOM coverage is the
  browser pass above.

## Status — HISTORICAL (2026-12-12, first implementation)
Working-tree changes only. **Not committed, not pushed, not deployed** — awaiting owner approval.

---

# Current status (review branch, pushed)

- **Branch:** `simplification-review-clean` on `origin` (github.com/Visura-algo/studybuddy),
  created directly from `origin/main` (`08b62c2`) — no merge into `main`, no deploy.
- **Commits on the branch:** `ebad996` (cherry-pick of `6462f89`, the original
  simplification commit, byte-identical content) plus a small review-fix commit on top
  (its SHA is in the push/commit report for that commit; a commit cannot contain its own SHA).
- The earlier `simplification-review` branch (`6462f89`, based on local `main` `b0f1e90`)
  still exists untouched.
- Database/Supabase configuration, themes, routes, student data and storage behaviour
  are unchanged by the simplification and by the review fix.

## Review fixes (on `simplification-review-clean`)
1. This file: historical status statements labelled above; current status recorded here.
2. Duplicate Exams destination removed — Exams card deleted from the **Revision** hub;
   kept in **Planner** (with next-exam date). The `exams` view/route is unchanged.
3. Duplicate upcoming-exam listing removed from the dashboard — kept once in the
   primary **Today** panel; removed from the secondary Upcoming Deadlines panel
   inside "Study activity, subjects & more".

## Review-fix verification (actually performed)
- `node --check js/app.js` / `js/i18n.js` — pass.
- `node tests/core.test.js` — **33/33**; `node tests/tutor-coverage.js` — **1000/1000**.
- i18n key parity: si and ta each miss **0** of the 209 English keys.
- Browser (local server, demo account, zero console errors):
  - Route sweep of all 17 pre-existing views — all render, correct area highlighted.
  - Hubs: Planner = tasks/tasks/exams/focus; Revision = revision/daily/mistakes (no Exams).
  - Dashboard HTML contains the upcoming exam title exactly **once** (Today panel);
    deadlines panel no longer lists it.
  - 390px mobile iframe: sidebar hidden, bottom nav shows the same 6 areas and fits
    (scrollWidth == clientWidth = 375px), simplified Home renders.
- Not verified: real Supabase/cloud login and physical Android device (not performed;
  those code paths are untouched). si/ta strings not visually QA'd on-device.
