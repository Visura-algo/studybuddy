# StudyBuddy Upgrade — Implementation Report (local, unpushed)

**Branch:** `studybuddy-upgrade` (from `phase-c-layout-auth` @ `c5fe018`, the Phase C0 safety commit)
**Status:** Implemented locally and browser-tested. **Not pushed, not merged, not deployed. No production migration applied.**

## What was built
1. **Navigation (Master §4):** desktop 8 areas (Home, Study, Planner, Revision, Paper Hub, Community,
   AI Tutor, Progress); mobile 5 slots (Home, Study, Planner, Revision, More) with a More sheet
   (Paper Hub, Community, AI Tutor, Progress, Settings). One parent per view (`VIEW_AREA` extended);
   no duplicate Exams links.
2. **Academic core (`js/store.js`):** `normalizeLevel`, `gradesForLevel`, `isValidGradeForLevel`,
   `validateMainSubjectSelection` (exactly 3 distinct ordered; General English/CGT rejected as mains),
   `archiveSubject/restoreSubject` (archive never deletes). Typed profile fields added additively
   (`firstName,lastName,displayName,school,schoolVisibility,grade,examYear,medium,stream,mainSubjects,
   generalEnglish,commonGeneralTest,subjectsPending,registrationStatus`) with legacy-safe defaults.
3. **Onboarding + Settings:** grade options filtered by level (rebuilt on level change); A/L gets three
   ordered selectors + separate GE/CGT toggles + "Not decided yet" provisional state; invalid grade/
   duplicate/GE-as-main selections rejected with inline errors; subject delete replaced by archive;
   level change in Settings archives other-level subjects; first/last/display/school fields added.
4. **Dedicated auth pages:** `login.html` (email/password, show/hide, forgot-password via existing
   Supabase reset flow, loading state, register link) and `register.html` (5 steps: Account ≥8 chars +
   confirm → Personal → Academic (free-text school, level→grade rules, medium vs interface language) →
   Subjects (O/L chips; A/L three ordered selects, provisional allowed) → Review & create). Drafts persist
   **without passwords**. Final submit uses the existing Supabase project or the existing local-account
   keys — existing accounts, demo, app.html auth card and Android start URL unchanged.
5. **Paper Hub (`vPapers`):** search + level/language/type filters over the repo's verified NIE
   syllabus documents and textbooks (70 cards; filters verified in browser), each with source attribution,
   hosted-document link and official-source link, plus external-source panel (Department of Examinations
   doenets.lk, NIE nie.lk, Past Papers Wiki homepage — labelled third-party). **No past-paper PDFs are
   hosted or invented:** the repo contains no verified past-paper metadata, so the hub currently surfaces
   official syllabi/textbooks honestly labelled as such and links out for papers.
6. **Community (`vCommunity`):** discover/join/leave/create groups (School/Class/O-L/A-L/subject/Study/
   General), public + private (request/approve), posts, comments, likes, report → moderator queue
   (owner removes/dismisses), mute/block, no DMs/emails/directories/anonymous posting. Runs today as a
   clearly-labelled **local-first mirror** (`sb_community_v1_<email>`); the server tables + RLS in the
   migration below are the production path once applied to a test project.
7. **Languages:** Noto Sans Tamil added; new keys (nav/papers/community/register) in en/si/ta with
   tested parity; existing flat-dict architecture preserved.
8. **Cloud-read safety (C0) preserved verbatim** — tri-state fetch, push gate, single-flight, stale-token
   rejection untouched by this work.

## Database
- Created (repo only, **NOT applied**): `supabase/migrations/20261216_community_papers_academic.sql` —
  additive `profiles` academic columns + grade/level CHECK, `academic_subject_selections` (ordered,
  archived, partial-unique), `papers` (rights/status workflow), `groups/memberships/posts/comments/
  reactions/reports/moderation_actions/user_blocks` with RLS (security-definer membership helpers,
  append-only moderation audit, no DM table).
- `syncProfile` now also best-effort-writes typed academic fields in a *separate* update so
  pre-migration projects keep the legacy payload working.

## Tests executed (2026-12-12)
| Command | Result |
|---|---|
| `node --check js/app.js js/store.js js/auth-pages.js js/i18n.js` | pass |
| `node tests/core.test.js` | 33/33 |
| `node tests/tutor-coverage.js` | 1000/1000 |
| `node tests/cloud-read-safety.test.js` | 13/13 |
| `node tests/upgrade.test.js` (new) | 7/7 — grade rules, 3-subject rules, archive/restore, legacy profile defaults, i18n parity, paper-data integrity, catalogue isolation |
| Browser (local server) | login page loads w/ toggle+forgot; register: short password rejected, A/L grades = [12,13], 3 subject selects (63 options), review lists Physics·Chemistry·Biology, draft contains no password, **final submit not executed**; desktop nav = 8 areas; mobile 390px + 320px: 5 slots fit, More sheet opens with correct items; Paper Hub 70 cards → 3 on “Physics” search; Community: joined group + posted successfully; route sweep all 23 views render; **0 console errors** |

## Known limitations / blockers (documented, not hidden)
- **Live Supabase not tested:** no real sign-in/sign-up/Community-RLS run (would touch production).
  Migration must be applied to a test project first (separate approval), then live-tested.
- **Paper Hub content:** no verified past-paper dataset exists in the repo; hub v1 = official
  syllabi/textbooks + outbound official/third-party links. A curated, rights-checked papers
  metadata set is a follow-up data task (admin workflow exists in the migration).
- **Circular 2016/13 Annex 01** combination matrix still unverified — only verified rules enforced.
- si/ta visual QA on device not performed (parity is programmatic); physical Android not tested.
- Community moderation staffing must be named before any public launch (Master §10.7).

## Commits (local only)
See `git log studybuddy-upgrade` — academic core, app upgrade, auth pages, docs.
Nothing was pushed, merged or deployed.

---

# Addendum — Pre-release remediation R1–R3 (2026-12-12, local only)

Source of truth: `PRE_RELEASE_AUDIT.md` (P0/P1 findings).
- **R1 (Community migration):** membership INSERT split (self = member/requested only; mods cannot grant owner) + BEFORE INSERT/UPDATE guard triggers (role immutability for non-mods; self-service limited to leaving) + owner membership auto-created by AFTER INSERT trigger on groups + reactions split into read/insert-own/delete-own (no UPDATE policy) + reports INSERT forced `status='open'` + least-privilege GRANT/REVOKE hardening. pgTAP suite written at `supabase/tests/community_rls_test.sql` (23 assertions: anon deny, outsider deny, self-promotion deny, private invisibility, like/report rules, moderator actions) — **NOT EXECUTED**: no Supabase CLI/Docker/psql/pgTAP available in this environment (verified). Server-side verification therefore remains outstanding; Community stays disabled for real students.
- **R2 (Academic registration):** provisional A/L students no longer receive default subjects — `buildState` in `js/auth-pages.js` no longer falls back to `defaultSubjects()`, `enterApp` skips `ensureDefaultSubjects` for `completed`/`subjects_pending` registrations, onboarding provisional strips untouched default subjects. Browser-verified: provisional review shows “Not decided yet (provisional)”, draft has no password, and a `subjects_pending` profile keeps 0 subjects across reload. Final register submit still not executed against live Supabase.
- **R3 (Data integrity):** deletion tombstones in the state document (`state.tombstones`, recorded by task/note/card/exam/mistake/unit/topic delete handlers and saved-resource removal; union-merged with later-deletion-wins and applied in `mergeCloudStates`), and `savedResources` union-by-key merge (later `savedAt` wins; removal tombstone beats stale copies, re-save beats older tombstone). Backward compatible: legacy states without either field merge unchanged (tested). Residual: pre-fix clients don't write tombstones, so cross-version resurrection remains possible until all clients update; server version/CAS still future work.
- **Tests:** upgrade 11/11 (incl. tombstone non-resurrection, saved-resource cross-device merge, legacy compat), core 33/33, cloud-read safety 13/13, tutor 1000/1000, syntax pass. Browser: provisional flow, task deletion tombstone persisted across reload, subjects_pending guard — 0 console errors.
- **Not pushed/merged/deployed; no migration applied anywhere.**
