# ArrowStudy — Changelog

## Unreleased — 2026-12-16 (PR #4 verification fixes, local/banch only)
- Fixed unstaged FAB markup/CSS omitted from the personalized-daily commit; added historical
  assignment import RPC to migration 20261217 and best-effort frontend assignment/import hooks
  (no-op until migration applied); expanded pgTAP suite to 11 assertions (not executed — no
  Supabase test environment available). SW v38.


## Unreleased — 2026-12-16 (personalized subjects, smart daily revision, subject FAB)
- Permanent no-repeat daily engine with assignment ledger, fair subject rotation and question
  exhaustion states; floating subject-management shortcut (archive/restore, history preserved);
  active-subject filtering across dropdowns/dashboard/daily; onboarding timestamps + O/L ≥1 subject.
  Repo-only migration 20261217 + pgTAP suite (not applied/executed). Tests: upgrade 16/16,
  core 33/33, tutor 1000/1000, C0 13/13; browser FAB + daily stability verified.


## Unreleased — 2026-12-16 (automatic revision-to-flashcard, local only)
- Daily Revision answers now auto-create/update a linked flashcard (question → front, correct
  answer → back, bank explanation → short note) with subject/topic linking, dedupe by question id,
  incorrect-answer priority (due now, lapses+1), correct-answer SRS preservation. New
  "Revision Flashcards" panel + filter in Revision Centre; en/si/ta strings; SW v36.
  Tests: upgrade 14/14, core 33/33, tutor 1000/1000, C0 13/13; browser E2E verified
  (create on answer, toast, persistence after reload). Not pushed/deployed.


## Unreleased — 2026-12-16 (final release-readiness pass)
- Re-verified current build independently: syntax checks pass; core 33/33, tutor 1000/1000,
  cloud-read safety 13/13, upgrade 11/11. Browser: all 24 routes render; task create/edit/delete
  (tombstone recorded), note create/delete, topic tracking, flashcard flip+grade, offline AI Tutor
  answer, theme + si/ta language switching, persistence across reload, back/forward + deep links,
  SW `arrowstudy-v35` active, manifest OK, 320px/1024px no overflow, 0 console errors.
- No release-blocking defects found; no code changes made in this pass. Community remains
  hard-disabled pending test-project RLS verification (pgTAP suite written, not executed).



## Unreleased — 2026-12-09 (scope + cloud accounts)
- Bugfix found by browser QA: task/note forms silently did nothing in real browsers because a hidden
  field named `id` shadows `form.id` (handler compares `f.id === 'taskForm'`). Renamed hidden fields
  to `editId` in both forms; verified in browser (create task with/without deadline, edit, overdue→complete, note create).
- Owner clarified scope: **website only for now**; cloud sync + native apps deferred to later
  (scaffolds parked, see DECISIONS D10). Re-verified website: core tests + UI smoke test pass.
- Owner then requested real accounts (Session 2, DECISIONS D11): **Supabase cloud accounts live** —
  free project `studybuddy` (Singapore), email sign-up/log-in (confirmation OFF for instant start),
  per-user synced state in `study_state` (RLS). Public anon key in `js/config.js`.
  Verified: REST backend test (signup/upsert/read/anon-sees-0) + UI test (signup→logout→login). Local/demo offline fallback retained.
- Default subjects for every new account (owner request): **Mathematics, Biology, Physics, Chemistry, ICT**
  (`defaultSubjects()` in store.js; demo seed remapped to the same five). SW cache bumped to v3.
- Fix: accounts created BEFORE default subjects existed showed none — `ensureDefaultSubjects()`
  now runs on every login (app.js enterApp) adding only missing subjects by name; existing untouched. SW cache v4.
- **AI Tutor fixed (owner request):** lessons expanded to all five subjects (percentages, algebra,
  trigonometry, respiration, digestion, ecosystems, speed, electricity, light, acids/pH, atoms, metals,
  CPU/hardware-software, internet safety, spreadsheets…), numeric solvers for %/speed, answers from the
  student's own flashcards, topic-menu fallback, and OPTIONAL cloud AI (Settings → AI Tutor: bring your
  own free Groq/OpenAI/OpenRouter key; key stored on-device only, stripped from sync). SW cache v6.
- **1,000-question AI check (owner watched live):** generated 200 questions/subject × 5 subjects
  (5 phrasings × 40 syllabus topics). Built-in tutor went 201/1000 → **1000/1000** after expanded
  lessons + fixing keyword-substring traps (exam-in-example, ratio-in-separation, graph-in-chromatography,
  cli-in-eclipses, rust-in-upthrust, memor-in-memory, fraction-in-refraction…). Watchable runner at
  `tutor-check.html`; automated guard `tests/tutor-coverage.js` now part of `npm test`. SW cache v7.
- **Conversational AI (100-conversation check, watched live):** tutor now remembers the previous
  question for follow-ups (“give an example of that” / “explain more simply”) with best-sentence
  selection; greeting+question in one message answers the question instead of only greeting.
  100 conversations × 3 turns (greeting cycled Hi/Hello/Hey/Ayubowan/Vanakkam → topic → follow-up,
  20 topics/subject): 87/100 → **100/100 conversations, 300/300 turns**. Watchable at
  `tutor-conversations.html`. SW cache v8.
- **UI/UX redesign + Focus Centre liquid-glass repair (DEPLOYED 2026-12-10, repo renamed to `studybuddy`):** StudyBuddy rebrand
  (SVG graduation-cap logo, spec colour tokens), grouped sidebar with Lucide icons + AI card,
  redesigned dashboard (hero goal ring, goals, weekly activity + log-session, subject progress,
  upcoming, recent materials, quick actions), onboarding (level/language/subjects), Focus Centre
  (glass segmented presets, glowing ring with timer text fitted inside, glass subject select) and a
  separate public homepage (`home.html`). All timer actions + session logging browser-tested; console clean.
- **Public homepage is now the front door (owner approved):** `/` = marketing homepage (ex-`home.html`),
  student app moved to `/app.html`; homepage CTAs deep-link to app auth/demo; PWA start_url → app.html;
  SW v12 with path-aware navigation caching. Same-origin accounts/data unchanged.
- **Homepage refinement (local, undeployed):** exact Sinhala hero tagline in Noto Sans Sinhala,
  Lucide icon system in glass containers (mock preview + features), blue/underlined links replaced
  with violet hover underlines, liquid-glass applied to homepage nav/cards/preview. SW cache v13 (pending deploy).
- **Launch-readiness (owner approved):** password-reset flow in the app (Supabase email link →
  set-new-password screen, recovery-landing guarded so it never auto-enters the app), homepage
  Privacy section (data/AI/no-ads/export summaries, still no invented claims), Supabase Auth
  redirect URLs configured for the deployed app. SW cache v16.
- **Curriculum Hub (local, undeployed):** O/L + A/L subject catalogue (js/curriculum-data.js, pending
  official verification), hub view with level/stream/category/search, subject cards, expandable
  chapters, topic status/confidence/difficult/notes/last-studied (synced in study_state, `done` kept
  compatible), add-subject + task/note creation from topics, dashboard weak topics, AI context from
  profile. Onboarding upgraded (grade/year/medium/stream + catalogue subjects). Admin Curriculum tab
  (document review workflow, publish/archive, change log) over new syllabus_* tables — **no official
  syllabus content seeded or fabricated**. SW cache v17 pending deploy.
- **Dashboard v2 (local, undeployed):** ocean-blue/cyan design tokens + Inter, reference-matching
  desktop dashboard (welcome band, overall-progress ring stat, topics/hours/streak cards, SVG study
  overview with period selector, Today's Focus, Upcoming Deadlines timeline, subject rings, quick
  tools, motivation card) and dedicated mobile layout (mobile header, 2 progress cards shown,
  quick-action cards, 4-item bottom nav Home/Syllabus/Revision/Settings). Real notifications panel
  (overdue/due-today/exams/cards/weak topics), profile menu, Ctrl+K search, 3-way Light/Dark/System
  themes with flash-free init. Existing views/data preserved. SW cache v17 pending deploy.
- **Background images + daily quote (owner request):** real photos on the homepage hero, dashboard
  welcome band and quote card under theme-aware ocean scrims (local files, SW-precached, card-colour
  fallback); motivation card becomes a Daily Quote card — one quote per local day (no back-to-back
  repeats, authors only where verified), ↻ refresh saved for the day without changing the rotation
  date, cross-tab sync via `storage` events, invalid-storage fallback. Light theme aligned to the
  ocean palette (#1769D2/#00B8D9). Core tests 15/15. SW cache v20.
- **Visual expansion + Syllabus Library (owner request):** 8 more photos (auth showcase, Curriculum
  Hub header, Focus hero, Revision banner, Syllabus Library header/cards, homepage CTA) under the
  same ocean scrims with card-colour fallbacks; quote library moved to expandable `js/quotes-data.js`
  (64 quotes × 8 categories, originals credited to StudyBuddy, no invented authors) with the same
  daily/refresh/tab-sync behaviour; new **Syllabus Library** section with verified official NIE
  PDFs preserved unmodified (Combined Mathematics eff. 2017 · 84pp, Physics impl. 2017 · 72pp,
  ICT eff. 2017 · 63pp; metadata + source + verified 2026-12-10 in `js/syllabus-data.js`), in-app
  PDF viewer (vendored PDF.js canvas rendering with scroll/zoom/page-jump, download + new-tab
  fallbacks, HEAD availability check).
  Core tests 18/18. SW cache v21.
- **Smart Daily Revision + XP + Pet Companion (master spec):** exactly-3 daily questions
  (Combined Maths/Physics/ICT, only from Completed topics, locked subjects never substituted),
  spaced-repetition stages 1/3/7/14/30d, one resumable challenge per local day; validated
  original question bank (42 Qs, explanations/hints/NIE-2017 sources in `js/question-bank.js`);
  idempotent XP ledger (+10/+7/+15 bonus, 45/day max) with spec level milestones; 6-pet companion
  with lazy Three.js models (emoji fallback), Baby/Growing/Fully-Grown evolution, cosmetic
  skills/outfits/accessories, 6 achievements; dashboard Pet/Daily/Achievements widgets; light
  accent aligned to spec (#087E98). Core tests 22/22. SW cache v23.
- **Post-deployment audit round (owner request):** server-side XP authority via Postgres RPCs
  (`20261212_xp_daily.sql`: xp_balances/xp_ledger/daily_questions/daily_challenges/daily_slots,
  RLS own-read, direct writes revoked, existing balances migrated as opening ledger rows);
  weekly (+25) and syllabus-milestone (+30) rewards with server + local idempotent claims;
  question bank expanded 44 → 68 validated originals; Curriculum Hub audited against official
  DoE O/L 2025(2026) + A/L 2026 timetables — all 53 O/L names verified, 8 missing A/L subjects
  added (Mathematics, Korean, six Technology subjects; names only, no invented topics;
  see CURRICULUM_AUDIT.md). Core tests 23/23. SW cache v24.
- **Curriculum Hub / Syllabus / Textbook restore (critical spec):** required pages surfaced in
  sidebar + 6-item mobile nav (incl. new Textbook Library + Achievements pages); Hub header with
  O/L–A/L selector, Physical/Biological Science stream split and search; verified official
  unit→topic→subtopic hierarchies with ☐/◐/☑ checklists for Combined Mathematics/Physics/ICT
  (from preserved NIE PDFs, progress in synced `officialProgress`, leaf-only counting);
  My Syllabus search/status filters + soft-remove preserving progress; Syllabus Library
  level/stream/subject/version filters; Textbook Library with 4 hosted NIE books + PDF.js
  reader; dashboard My Learning Progress panel. Server daily generation v2 reads official
  completions. Core tests 25/25. SW cache v25.
- **Live-deployment investigation fixes (owner report):** returning visitors could be served
  stale JS indefinitely (SW was cache-first for code) — service worker is now network-first for
  JS/CSS (v26), registration uses `updateViaCache:'none'`, Netlify serves `sw.js` with
  `no-store` and rewrites `/app → /app.html`; the auth screen's static text no longer claims
  device-only storage. Curriculum: O/L compulsory subjects grouped as **Core subjects** and an
  A/L **Common** stream added (General English + Common General Test in every stream), with
  legacy `science` profile back-compat. Verified live on Netlify (fresh + returning + fresh-login).
- **Cloud AI proxy LIVE (owner request):** Supabase Edge Function `tutor-ai` holds the Groq key
  server-side (owner pasted it into Supabase secrets; agent never saw it); logged-in users get
  ChatGPT-style answers with zero manual setup, personal-key mode retained as fallback.
  Model fallback added after Groq retired llama-3.3/3.1 names — defaults to `openai/gpt-oss-120b`
  (verified 200; anonymous calls 401). SW v10.
- **Rebrand (owner request): StudyBuddy → StudyX** everywhere user-visible (site title/brand, manifest,
  extension, docs, backup filenames); GitHub repo renamed `studybuddy` → `studyx`
  (live: https://visura-algo.github.io/studyx/). Internal keys/storage unchanged. SW cache v5.

## 1.0.0 — 2026-12-09 (Session 1: autonomous build)
### Added
- **Web app** (root): sign-up/log-in/local accounts + seeded demo account; dashboard with
  streaks and study-session logging; calendar & tasks (month view, priorities, filters);
  syllabus tracker (subjects/units/topics + progress); AI Study Lab (notes CRUD/search/pin/tags,
  text summariser, auto-flashcards from text); on-device AI Tutor (lessons + searches your notes);
  Exam Centre with countdowns and auto-generated MCQ quizzes; Mistake Bank (quiz wrong answers
  saved automatically); Revision Centre with SM-2-style spaced repetition; Analytics
  (weekly chart, by-subject minutes, syllabus %, quiz history).
- **Languages**: full UI in English, Sinhala (සිංහල) and Tamil (தமிழ்); **themes**: dark/light.
- **Offline-first PWA**: `manifest.webmanifest`, `icon.svg`, `sw.js` service-worker shell cache.
- **Browser extension** (`extension/`): MV3 Quick Capture popup for Chrome/Edge/Firefox.
- **Backend prepared** (`backend/`): Supabase Postgres schema (10 tables) + RLS + sync README.
- **Mobile prepared** (`mobile/`): Capacitor config; PWA install path documented.
- **Project memory**: README, PROJECT_STATUS, IMPLEMENTATION_PLAN, DECISIONS, BLOCKERS, this changelog.
### Tests
- `tests/core.test.js`: 9/9 pass (hashing, demo seed, analytics/streak, SRS scheduling,
  quiz option integrity, summarise/flashcard extraction, tutor topics + note search, export/import).
- Manual jsdom UI smoke test: demo login, all 10 views, flashcard flip+grade, tutor Q&A,
  full quiz → persisted quiz result; 0 JS errors.
- Two template typos found by `node --check` and fixed in-session (analytics headings).
### Known limitations (honest status — see BLOCKERS.md)
- Cloud sync not connected (needs owner's free Supabase project URL + anon key).
- Local accounts are demo-grade (not production security) until Supabase Auth lands.
- Native Android/iOS builds not compiled yet (PWA installable today; Capacitor ready).
- Tutor is on-device; cloud LLM is a later optional upgrade.
