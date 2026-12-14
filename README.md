# 🎓 ArrowStudy — Your direction. Your progress.

Offline-first study platform for students — **English · සිංහල · தமிழ்** — dark & light themes.
No paid services are required for the core app. Supabase cloud accounts and sync are configured, with local/demo fallback.

🌐 **Live website: https://visura-algo.github.io/studybuddy/** (GitHub Pages, canonical)

## Run it (30 seconds)

```bash
cd studybuddy
npm start            # = python -m http.server 8000
# open http://localhost:8000 → click "🚀 Explore demo account" to see the demo
```

Or open `index.html` directly in a browser (service-worker offline support requires http(s)).

## What's inside

| Module | Where | Status |
|---|---|---|
| Dashboard (due today, streak, log study session) | Web app | ✅ implemented; automated and browser checks recorded in CHANGELOG |
| Calendar & Tasks (month view, priorities, filters) | Web app | ✅ implemented; CRUD and persistence checked |
| Syllabus Tracker (subjects → units → topics, progress %) | Web app | ✅ implemented; browser checks recorded in CHANGELOG |
| AI Study Lab (notes, summaries, flashcards) | Web app | ✅ local study tools implemented |
| AI Tutor | Web app | ✅ built-in lessons; optional user-supplied cloud AI provider |
| Exam Centre, Mistake Bank and Revision Centre | Web app | ✅ implemented; see CHANGELOG for test coverage |
| Analytics | Web app | ✅ implemented; see CHANGELOG for test coverage |
| Languages EN/SI/TA + themes | Web app + Settings | ✅ implemented |
| Offline-first PWA | `manifest.webmanifest`, `sw.js` | ✅ installable over http(s); offline behavior depends on cached assets |
| Browser extension Quick Capture | `extension/` | ⚠️ local capture implemented; cloud sync is not verified as complete |
| Supabase backend | `js/config.js`, `backend/` | ⚠️ project and client integration configured; live auth/RLS verification remains outstanding |
| Native Android/iOS apps | `mobile/` | ⚠️ native builds/device behavior not verified; web PWA is the current focus |

## Accounts, sync & privacy

The web app is configured to use **Supabase Auth and per-user cloud state sync**. A local/demo fallback is also present for offline or demo use. The browser client contains a Supabase **anon** key; this is a public client key, not a service-role secret. Database access must remain protected by Row Level Security (RLS).

Live production sign-up/sign-in and database RLS isolation should be treated as **not independently verified** until tested against a safe test project/account. Do not put service-role keys or other secrets in browser files.

Use **Settings → Export backup (JSON)** to back up data; Import restores a backup.

## Tests

```bash
npm test
```

The current script runs `tests/core.test.js` and `tests/tutor-coverage.js`. Check the command output for the actual pass counts; historical counts are recorded in `CHANGELOG.md` and may change as tests evolve.

UI/browser verification and its limitations are recorded in `CHANGELOG.md` and the ArrowStudy audit/report documents. A passing automated suite does not by itself verify live Supabase auth, production RLS isolation, extension sync, or native-device behavior.

## Project memory (read these to resume anytime — say "Continue ArrowStudy")

`PROJECT_STATUS.md` · `IMPLEMENTATION_PLAN.md` · `DECISIONS.md` · `CHANGELOG.md` · `BLOCKERS.md`
