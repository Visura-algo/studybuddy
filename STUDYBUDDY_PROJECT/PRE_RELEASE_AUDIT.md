# StudyBuddy — Comprehensive Pre-Release Audit (READ-ONLY)

**Date:** 2026-12-12 · **Branch:** `studybuddy-upgrade` @ `1157e23eb883cbbfc4d8f302e24fff0ea1dee7ad`
**Method:** source inspection + executed existing tests + browser-verified behaviour from the
implementation phase records. No files modified, no accounts created, no live DB touched.
Classifications: **Confirmed vulnerability** · **Confirmed reliability defect** · **Potential risk** · **Not verified**.

## 1. Executive summary
The core application (local-first study features, Phase C0 sync safety, navigation, Library,
Paper Hub link-out) is in good shape and every executed test passes. **The upgrade is not yet
release-ready for real students in its Community/cloud-academic parts**: the Community server
schema exists only as an unapplied repo migration that itself contains a privilege-escalation
defect, and the served Community is a localStorage mirror. Live Supabase state was not verified
in this audit. Details and severities below; nothing here was exaggerated — live-unverified items
are labelled as such.

## 2. Verified Git state
Branch `studybuddy-upgrade` @ `1157e23` (Library commit, exact match). 6 commits ahead of
`origin/main` (`08b62c2`): `ebad996` → `18571ca` → `c5fe018` (C0) → `8795a24` → `66918b4` →
`0cdb396` → `da48793` → `1157e23` (8 total incl. base divergence history via 18571ca chain;
`git log 08b62c2..HEAD` lists the simplification chain). Remote: `main`=`08b62c2` (unchanged),
`simplification-review-clean`=`18571ca`; `studybuddy-upgrade`/`phase-c-layout-auth` not pushed.
Working tree: no tracked modifications; untracked = pre-existing Atlas reports,
`STUDYBUDDY_ENGINEERING_AUDIT/`, `STUDYBUDDY_PHASE_B/` only. No reports or user data changed by this audit.

## 3. Critical findings (P0 — release-blocking)
### P0-1 · Community server migration allows membership privilege escalation — *Confirmed vulnerability (in unapplied migration code)*
`supabase/migrations/20261216_community_papers_academic.sql:199-201`: the memberships INSERT policy
allows a user to insert **their own** row (`user_id = auth.uid()`) with **any role**, including
`owner`/`mod`, with `status='member'`. Any authenticated student could self-promote to owner of any
group, then read/remove content and manage members. **Must fix before applying the migration anywhere:**
restrict self-insert to `role='member'` (and `status='requested'` for private groups); role changes
only by existing owner/admin via a separate policy/RPC.
### P0-2 · Community must not be exposed to real students yet — *Confirmed reliability/safety defect*
The shipped Community UI is a localStorage mirror (`sb_community_v1_<email>`, `js/app.js` `commLoad/commSave`).
Membership, private-group invisibility and moderation are enforced only in client rendering logic;
anyone with device/localStorage access can read or tamper with all of it, and nothing syncs or is
moderated server-side. The UI carries a preview disclaimer, which mitigates deception, but the
feature must remain **disabled for real student cohorts** until: migration defects fixed → applied to a
test Supabase project → pgTAP allow/deny suite passes → moderation owner named (Master §10.7).
Related migration defects found by review: group INSERT creates no owner membership row, so
`is_group_member(owner)` is false and the owner cannot post in their own group (inconsistency);
reactions `FOR ALL` policy USING clause lacks `user_id = auth.uid()`, permitting deletion/toggling
of other users' reactions (like manipulation); reports INSERT does not constrain `status`, allowing
pre-actioned spoofed reports. All in `20261216…sql:188-231` region. *Confirmed by code review; not live-tested (migration unapplied).*

## 4. High-risk findings (P1)
- **P1-1 Deletion resurrection (pre-existing, still present)** — *Confirmed reliability defect.* `mergeCloudStates` (`js/store.js`, union-by-id) has no tombstones: a stale device re-push resurrects deleted tasks/notes/units/topics and can resurrect deselected subjects (Phase A Issue #1, re-verified: no `savedResources`/tombstone handling in merge).
- **P1-2 Saved Resources lost across devices** — *Confirmed reliability defect (new Library feature).* `savedResources` is absent from `mergeCloudStates`: merge output starts as a copy of *local*, so remote saves are discarded and a stale device's empty list overwrites the other's on next push. Local persistence + reload verified working; cross-device sync is not.
- **P1-3 Provisional/no-subject registration seeds wrong defaults** — *Confirmed reliability defect.* `js/auth-pages.js:251-255`: A/L provisional (or O/L with none chosen) yields `solid=[]`, then `C.defaultSubjects()` (Maths/Bio/Physics/Chemistry/ICT) is silently seeded — the exact personalisation bug the upgrade set out to remove, on the provisional path.
- **P1-4 Local-only accounts use demo-grade hashing** — *Confirmed vulnerability (conditional).* `js/store.js:15-19` djb2 + ≥4-char local passwords (`js/app.js` signup fallback; register page requires 8 but local-account path via app.html still allows 4). Active only when cloud is unconfigured/unreachable; code itself warns "NOT real security". Label/gate or remove local account creation before public release.
- **P1-5 Check-then-act sync race + client-clock conflict resolution** — *Potential risk (code-confirmed design gap).* Push guard is read-check-merge-write with client-generated `updated_at`; no server version/CAS (`study_state` schema). Near-simultaneous pushes can still lose a merge (Phase A Issues #4/#6/#12). C0 fixed the *failed-read* path, not this.
- **P1-6 Migration depends on unverified live objects** — *Not verified.* `20261216` policies call `public.is_admin_user()` (from `20261210`); if the live project lacks that migration, applying 20261216 fails partway. Live schema must be inventoried before any apply.

## 5. Medium-risk findings (P2)
- **P2-1 No pgTAP/RLS test suite in repo** — policies are code-reviewed only; Supabase guidance (R3) recommends allow+deny suites per table. *Confirmed gap.*
- **P2-2 No CSP/security headers** — `netlify.toml:15-23` sets only cache headers; GitHub Pages cannot set custom headers. Clickjacking/MIME-sniffing exposure is low for this app but unmitigated on Pages. *Confirmed.*
- **P2-3 CDN dependencies without SRI** — Supabase JS (`@2` range) and Lucide (pinned `0.469.0`) load from CDNs with no integrity attributes. *Potential supply-chain risk.*
- **P2-4 Legacy profiles can hold invalid grades** (6–8 from pre-upgrade onboarding) until edited; client now rejects new invalid combos, but stored legacy values persist and typed-column sync would fail the DB CHECK once applied — backfill/cleanup plan needed in migration rollout. *Confirmed in code paths.*
- **P2-5 Logout can drop a pending cloud push** (local copy retained; Phase A Issue #10) — cloud staleness only, no local loss. *Confirmed.*
- **P2-6 Parallel-push race is fixed by single-flight, but retry/flush during degraded mode** relies on the 5 s read-retry loop with no attempt cap (bounded by logout) — battery/network chatter only. *Potential.*

## 6. Low-risk findings (P3)
- Auth error messages surface raw Supabase messages on login/register (minor info disclosure).
- Dialogs lack full focus-trap (Esc handling exists in places); contrast of `--muted2` pairs unverified against WCAG AA.
- Service worker `CACHE = 'studybuddy-v32'` is manually bumped — stale-asset risk if a release forgets (mitigated by network-first JS/CSS handlers in `sw.js`).
- Anon Supabase key is shipped in `js/config.js` — public by design and only safe while RLS is correct live; live RLS is **[UNVERIFIED]** in this audit.
- **Not found (checked):** no service-role key or credentials in the upgrade diff (grep clean); user-content rendering consistently uses `esc()` (`js/app.js:8`, covering `&<>"'`), sampled in chat/community/papers/settings paths — no XSS found by inspection. This is inspection evidence, not a fuzz result.

## 7. Positive verifications
- **C0 protections intact:** tri-state initial read, `canPushCloud` gate, stale-token rejection, single-flight — logic-tested (13/13) and unchanged by the upgrade **[TEST]**.
- **Academic client rules:** grade/level, exactly-3-distinct-ordered, GE/CGT separation, provisional state, archive-never-delete — unit-tested (8/8) **[TEST]**.
- **Paper Hub/Library integrity:** every hub document's `sourceUrl` is nie.lk and every hosted file exists (test-asserted); no invented paper links; unavailable resources show honest empty states **[TEST + BROWSER]**.
- **RLS (repo) design:** own-row policies, community membership helper pattern (security-definer, pinned `search_path`), append-only moderation audit, no DM table — **code-reviewed**; the defects in §3 are the exceptions, now documented.
- **Offline/local:** synchronous localStorage saves precede any network activity; failed reads never overwrite local data.

## 8. Tests actually executed (this audit session)
| Command | Result |
|---|---|
| `node --check js/app.js js/store.js js/auth-pages.js js/i18n.js` | pass |
| `node tests/core.test.js` | 33/33 |
| `node tests/tutor-coverage.js` | 1000/1000 |
| `node tests/cloud-read-safety.test.js` | 13/13 |
| `node tests/upgrade.test.js` | 8/8 (incl. i18n parity + paper-data integrity) |
No new code/tests added during the audit, per instructions. Browser evidence cited is from the implementation-phase runs (routes, register steps, mobile 320/390, Library save/remove/reload) — not re-executed against live services here.

## 9. Database/RLS verification boundaries
**Code-reviewed only:** `backend/schema.sql`, migrations `20261210`–`20261216`, `js/config.js` handling, `syncProfile` guarded best-effort academic update. **Not verified:** live Supabase schema/policies/triggers, email-provider settings, redirect URLs, whether `20261210`+ are applied. No policy was tested against a live or test database in this audit (no test project access in this session). Treat every RLS statement about production as **[UNVERIFIED]** until a test-project run with pgTAP deny-cases (esp. P0-1 fix) passes.

## 10. Safe for release (with existing caveats)
Core study app for existing cloud/local accounts (with C0 sync), dashboard/navigation, syllabus/tasks/flashcards/revision/mistakes/analytics, Library (local + same-device), Paper Hub as link-out catalogue, login/register *pages* — subject to §12 fixes and the outstanding real-cloud + si/ta-visual + Android checks from earlier phases.

## 11. Must remain disabled until fixed + verified
Community server mode (and arguably the community surface for real cohorts at all) · applying migration `20261216` anywhere until P0-1/races in §3 are fixed · `production` deployment of this branch until §12 items 1–4 are done.

## 12. Required fixes, prioritised
1. Fix `20261216` membership policy (self-insert = member/requested only) + reactions/reports policies + owner-membership creation; add pgTAP suite. Apply to a **test** project only.
2. Fix provisional-registration default seeding (`auth-pages.js:251-255` + onboarding empty-selection path).
3. Add tombstones + server version/CAS (or accept/document deletion-resurrection risk explicitly) and merge `savedResources` union-by-key in `mergeCloudStates`.
4. Decide local-account fate (label demo-only or remove creation path); plan legacy invalid-grade backfill before applying CHECK constraints.
5. Live verification pass: real cloud sign-in/up/reset, RLS deny probes, si/ta visual QA, physical Android, backup/restore rehearsal.

## 13. Recommended deployment sequence
Fix §12.1–12.2 in repo → test-project migration + pgTAP + live-flow tests → owner approval → production backup + restore rehearsal → approved production migration → merge `studybuddy-upgrade` (separate approval) → deploy GitHub Pages (canonical) → smoke tests → Netlify parity decision → enable Community only after moderation owner named + queue staffed.
