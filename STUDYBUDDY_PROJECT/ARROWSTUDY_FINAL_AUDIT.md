# ArrowStudy — Final Audit (completion mission, 2026-12-14)

Baseline: `studybuddy-upgrade`/`main` @ `88ac767` (live on GitHub Pages). Evidence labels:
[CODE] source-verified · [TEST] executed test · [BROWSER] browser-verified · [UNVERIFIED] not checked live.

## 1. Architecture overview
Single-page app (`app.html` shell + `js/app.js` renderers into `#viewRoot`), pure UMD core
`js/store.js` (Node-tested), static data modules (curriculum 117 subjects, syllabus/textbook/question
banks), Supabase Auth + `study_state` JSON-doc sync with C0 tri-state/single-flight protections,
localStorage-first persistence, PWA (`sw.js` v34, manifest ArrowStudy), Capacitor Android wrapper
(widgets/bridge), browser extension, admin panel. Community UI exists but is **hard-disabled**
(`COMMUNITY_ENABLED=false`, showView redirect) pending server RLS verification.

## 2–3. Feature inventory & status
| Feature | Status | Evidence |
|---|---|---|
| Dashboard (Next-up/Today/progress) | Working | [BROWSER] previous sessions |
| Navigation 8-area desktop / 5+More mobile, Library, Paper Hub | Working | [BROWSER] desktop + 320/390px iframe |
| My Syllabus / Curriculum Hub (117, level-filtered) | Working | [CODE]+[TEST] catalogue tests |
| Syllabus Library / Textbooks (NIE, file-existence tested) | Working | [TEST] |
| Tasks/Calendar/Planner, Exams countdowns, Focus timer | Working | [BROWSER] create/persist journey |
| Flashcards SRS + Daily Revision (3 subjects) | Working | [TEST] SRS/daily suites; [BROWSER] flip |
| Mistake Bank, Analytics, Achievements/XP/Pet | Working | [TEST] |
| AI Tutor offline engine | Working | [TEST] 1000/1000 coverage |
| AI Tutor cloud (Edge Function) | Partially verified | [CODE] exists; live key **[UNVERIFIED]** |
| Study Lab (summarize/flashcards from text) | Working | [TEST] |
| Notes + Study Materials (Resource Library) | Working | [BROWSER] create/persist |
| Saved Resources (Library) | Working locally; cross-device merge fixed (R3) | [TEST] merge suite |
| Auth: dedicated login/register pages, local + cloud accounts, reset | Working (pages/flows client-verified); live submission **[UNVERIFIED]** by design (no real accounts created) | [BROWSER] validation-only |
| Onboarding/settings academic fields | Working | [TEST]+[CODE] grade/level rules |
| i18n en/si/ta | Working (parity tested); visual device QA **[UNVERIFIED]** | [TEST] parity |
| PWA manifest/SW/offline shell | Working | [BROWSER] SW controller active; offline fallback by code |
| Browser extension (quick capture) | UI present (rebranded); sync flow **[UNVERIFIED]** | [CODE] only |
| Admin panel | Present (rebranded); live admin **[UNVERIFIED]** | [CODE] only |
| Community | **Disabled in production** (hard gate) — local mirror code retained for future enablement | [BROWSER] nav/DOM absent, direct nav redirects |

## 4. Bugs / technical issues found in this pass
1. **No browser back/forward support** — SPA `showView` never touches History API (only a `replaceState` for password-reset). Back button leaves the app instead of returning to the previous section. **Fix in this mission (Phase 3A).**
2. **Wasted preload** — `app.html` preloads `welcome-desk.jpg` (169 KB) on the auth screen where it's never shown. **Fix: remove preload.**
3. **No Esc-to-close** for pop panels/More sheet. **Fix in this mission.**
4. **Double-submit risk** on app forms (rapid double-click can double-add before re-render). **Fix: generic busy guard.**
5. Known carried-over items (documented, not regressed): deletion tombstones are client-only (pre-fix clients can still resurrect — PRE_RELEASE_AUDIT P1-1 residual); no server version/CAS; pgTAP suite unexecuted (no test DB available); local-only accounts use demo hashing; no CSP headers possible on Pages.

## 5. Performance problems
- JS payload is large by design (app.js 265 KB + store 128 KB + data modules several hundred KB, all render-blocking classic scripts, no bundling/minification — static Pages hosting). [CODE]
- 11 photos ≈1.5 MB; syllabus/textbook cards reference images eagerly. [CODE]
- Sync: debounced pushes + background retries are bounded; graded earlier as acceptable.
- Lighthouse measurement taken in this mission (see final report) rather than assumed.

## 6. Security concerns
See `PRE_RELEASE_AUDIT.md` (R1–R3 remediation in `64ef389`): community RLS migration hardened but
**unapplied/unverified**; XSS surface sampled clean (`esc()` everywhere user content renders);
anon key public-by-design (RLS-dependent, live **[UNVERIFIED]**); no service-role key in repo (grep-verified
repeatedly); CDN scripts without SRI (P2). No new issues found in this pass beyond #4 above.

## 7. Compatibility risks
Renaming anything in `sb_*` storage keys, Supabase identifiers, Android applicationId, or the
`/studybuddy/` URL path would break existing users — all deliberately retained (BRAND_AUDIT.md).
Service-worker cache naming changed to `arrowstudy-v34` (caches are disposable, safe).

## 8. UX problems
Back/forward (#4.1), Esc dismissal (#4.3), double-submit (#4.4), auth-screen preload waste (#4.2).
Otherwise Phase A/C1 patterns hold: predictable nav, skeleton-less but instant local renders,
empty states present on major lists, reduced-motion respected, focus rings present.

## 9. Required fixes (this mission)
History integration (pushState/popstate + hash deep-link on load, Android widget routes unaffected),
Esc handling, submit guard, preload removal. Everything else: verify-only.

## 10. Testing strategy
Existing suites (core/tutor/C0/upgrade) + syntax + browser journeys: navigation incl. back/forward,
task/note CRUD persistence, flashcards, Library, themes, si/ta switch, responsive iframes
(320/390/768), offline shell (SW controller), console/network error check. Cloud-auth submissions
and device testing remain **[UNVERIFIED]** (no test accounts created against production).

## 11. Known limitations
Live Supabase/RLS/pgTAP unverified (no test project) · Community disabled by design · provisional/
legacy profile edges documented in BRAND_AUDIT + PRE_RELEASE_AUDIT · Android wrapper not rebuilt
(WebView behaviour **[UNVERIFIED]** this pass) · `arrowstudy.online` not purchased/configured (checklist in final report).
