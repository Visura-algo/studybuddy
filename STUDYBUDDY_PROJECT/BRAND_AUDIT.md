# ArrowStudy — Complete Brand Identity & Project Rename Audit (2026-12-14)

Baseline: `studybuddy-upgrade` @ `72e7747` (live on GitHub Pages from `main`).
Classes: **A** branding (must become ArrowStudy) · **B** project metadata (should, where safe) ·
**C** technical compatibility (retain) · **D** external infrastructure (migration plan required) ·
**E** historical records (unchanged).

## Audit table

| Location | Current identity (at audit start) | Required | Action | Risk |
|---|---|---|---|---|
| `app.html`, `index.html`, `login.html`, `register.html`, `admin.html`, `download/index.html` titles/brands/taglines | ArrowStudy already (72e7747) | ArrowStudy | — (verified; `download/` fixed in this pass) | — |
| `extension/manifest.json` name/short_name/description/default_title; `extension/popup.html` heading/button; `extension/popup.js` status text | StudyBuddy Quick Capture | ArrowStudy | **Done (A)** | Low: extension display name only; storage keys untouched |
| `admin.js` confirm text, comments, CSV download filenames; `admin.css` comment | StudyBuddy | ArrowStudy | **Done (A/B)** | Low |
| `js/app.js` backup download filename | `studybuddy-backup-*.json` | `arrowstudy-backup-*.json` | **Done (B)** | None (new downloads only) |
| `js/store.js`, `js/cosmic.js`, `js/curriculum-data.js`, `js/official-syllabus-data.js`, `js/question-bank.js`, `js/syllabus-data.js`, `js/textbook-data.js`, `styles.css` header comments | StudyBuddy | ArrowStudy | **Done (B)** | None (comments) |
| `js/i18n.js` user-visible strings | ArrowStudy already | ArrowStudy | — verified | — |
| `js/quotes-data.js` quote attribution author | StudyBuddy (40 quotes) | ArrowStudy | **Done in rebrand (A)**; test allowlist updated | Low |
| `README.md` live-URL line | Netlify listed as primary live site | GitHub Pages canonical | **Done (B)** — line corrected | None |
| `package.json` name/description | `studyx` / StudyBuddy description | `arrowstudy` | **Done (B)** | Low: no workspace consumers of the name found |
| `mobile/package.json` name/description | `studybuddy-mobile` | `arrowstudy-mobile` | **Done (B)** | Low |
| `mobile/android/.../values/strings.xml` `app_name`, `title_activity_main` | StudyBuddy | ArrowStudy | **Done (A)** — label only | Low |
| `mobile/.../values/widget_strings.xml` widget names/descriptions/logged-out text | StudyBuddy | ArrowStudy | **Done (A)** | Low |
| `mobile/capacitor.config.ts` `appName` | StudyBuddy | ArrowStudy | **Done** | Low |
| `mobile/capacitor.config.ts` `appId: com.studybuddy.app`; AndroidManifest scheme `studybuddy://`; `package_name`/`custom_url_scheme` strings; Java package `com.studybuddy.app` | com.studybuddy.app | — | **Retained (C)**: Android applicationId/package/scheme are install identity; changing them breaks existing installs, deep links and widget registration. Display label changed instead. | High if changed |
| `.github/workflows/uptime.yml` URLs (`visura-algo.github.io/studybuddy/…`, `studybuddy-lk.netlify.app`) | studybuddy path/host | — | **Retained (D)**: production URL path is tied to repo name `studybuddy`; changes only with repo rename (below) | High if changed alone |
| `robots.txt`, `sitemap.xml`, `index.html` canonical/OG URL, `app.html` og:url (Netlify host) | …/studybuddy/… + studybuddy-lk.netlify.app | — | **Retained (D)** for the same reason; og:image paths already updated to branding assets | Medium |
| `js/config.js` comment “free project "studybuddy"” (Supabase project slug) | studybuddy | — | **Retained (C/D)**: describes the actual Supabase project identifier; display-name rename in Supabase dashboard is an external, owner-only change with no functional effect | Low |
| Supabase identifiers: project ref `dvzoqfsbaovyqbtidxtb`, anon key, tables (`study_state`, `sb_*` RPCs), buckets, auth redirect URLs | studybuddy-era identifiers | — | **Retained (C/D)**: immutable/pinned by live config; renaming requires inventory + test-project verification. No migrations applied. | Critical if forced |
| Browser storage: `sb_accounts_v1`, `sb_session_v1`, `sb_state_v1_<email>`, `sb_theme_pref`, `sb_community_v1_*`, cache names (now `arrowstudy-v34`) | sb_* / mixed | — | **Retained (C)**: renaming keys would orphan every existing user's local data. Cache name already ArrowStudy (caches are disposable). | Critical if changed |
| Demo account email `demo@studybuddy.local`, seed data identifiers | studybuddy.local | — | **Retained (C)**: account identity in existing demo/local data | Medium |
| Tutor/system strings, notifications, toasts, onboarding | ArrowStudy (72e7747) | ArrowStudy | — verified ("ArrowStudy Tutor" system prompt, notifications) | — |
| `netlify.toml`, `backend/README.md`, `DESIGN.md`, `BETA_*.md`, `ANDROID_*.md`, `ATLAS_*.md`, `COSMIC_*.md`, `CHANGELOG.md`, `DECISIONS.md`, `EXISTING_PROJECT_AUDIT.md`, `SIMPLIFICATION_PLAN.md`, `STUDYBUDDY_PROJECT/*`, `STUDYBUDDY_PHASE_B/*`, `STUDYBUDDY_ENGINEERING_AUDIT/*` (untracked), `tests/load/studybuddy-journey.js` | StudyBuddy (historical) | — | **Retained (E)**: historical/audit records intentionally unchanged; `netlify.toml` comment updated | None |
| GitHub repository name `Visura-algo/studybuddy` | studybuddy | arrowstudy (future) | **Deferred (D)** — see migration plan below | High if done casually |
| Future domain `ArrowStudy.lk` | not registered (per owner) | — | **Not actioned (D)** — no purchase/DNS/config change in this release | — |

## GitHub repository rename assessment (Phase 4)
**Recommendation: do not rename `Visura-algo/studybuddy` yet.** What a rename would affect:
- **GitHub Pages URL:** `visura-algo.github.io/studybuddy/` → `…/arrowstudy/`. GitHub redirects renamed-repo web/git URLs, but Pages path redirects and PWA scope/start_url expectations must be re-verified; the current canonical URL in every doc/SEO/canonical tag changes.
- **Supabase Auth redirect allowlist** (dashboard-side, unverifiable from repo): any `…/studybuddy/*` entries must gain `…/arrowstudy/*` entries *before* the rename or password-reset/OAuth returns break. This audit cannot inspect those settings.
- **Remotes/CI:** local remotes + `uptime.yml` URLs + `robots.txt`/`sitemap.xml`/canonical/OG URLs must move together.
- **Android:** applicationId stays `com.studybuddy.app` (C) regardless — no impact.
- **Safe sequence (when owner is ready):** (1) inventory Supabase redirect/CORS allowlists; (2) add new-origin entries; (3) rename repo in GitHub settings; (4) update remotes, workflow URLs, sitemap/robots/canonical in one commit; (5) push `main`, wait for Pages, verify old URL redirect + new URL + auth redirects; (6) only then consider `ArrowStudy.lk` custom domain (separate DNS + Pages custom-domain config + Supabase allowlist). Until step (1) is verifiable, renaming is **not safe** — left unchanged.

## Final old-brand scan (post-rename, active paths)
`git grep -i studybuddy` over active code/pages/metadata returns only: production URLs tied to the
repo name (D), Supabase project slug comment (C), Android applicationId/scheme (C), demo account
email (C), storage keys `sb_*` (C, lowercase), `.gitignore` backup pattern (C — must match legacy
files), load-test filename, and historical documents (E). No unintended user-facing StudyBuddy
remains in the deployed web app.
