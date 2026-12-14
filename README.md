# 🎓 ArrowStudy — Your direction. Your progress.

Offline-first study platform for students — **English · සිංහල · தமிழ்** — dark & light themes.
No paid services. Cloud accounts (Supabase) are connected — sign up once, use it on any device.

🌐 **Live website: https://studybuddy-lk.netlify.app/** (mirror: https://visura-algo.github.io/studybuddy/)

## Run it (30 seconds)

```bash
cd studybuddy
npm start            # = python -m http.server 8000
# open http://localhost:8000 → click "🚀 Explore demo account" to see everything instantly
```

Or just open `index.html` directly in a browser (works too; service-worker offline needs http).

## What's inside

| Module | Where | Status |
|---|---|---|
| Dashboard (due today, streak, log study session) | Web app | ✅ working, tested |
| Calendar & Tasks (month view, priorities, filters) | Web app | ✅ working |
| Syllabus Tracker (subjects → units → topics, progress %) | Web app | ✅ working |
| AI Study Lab (notes CRUD, text → summary, text → flashcards) | Web app | ✅ working (on-device) |
| AI Tutor (built-in lessons + searches *your* notes) | Web app | ✅ working (local; cloud LLM is a plug-in upgrade) |
| Exam Centre (countdowns + auto-quiz from flashcards) | Web app | ✅ working |
| Mistake Bank (wrong quiz answers land here automatically) | Web app | ✅ working |
| Revision Centre (spaced repetition: Again/Good/Easy) | Web app | ✅ working |
| Analytics (weekly minutes, by-subject, streaks, quiz history) | Web app | ✅ working |
| Languages EN/SI/TA + dark/light themes | Web app + Settings | ✅ working |
| Offline-first PWA (installable, service worker) | `manifest.webmanifest`, `sw.js` | ✅ working over http(s) |
| Browser extension Quick Capture (Chrome/Edge/Firefox MV3) | `extension/` | ✅ captures locally; 1-click sync pending cloud |
| Backend (Supabase Postgres + RLS schema) | `backend/` | 📋 prepared, needs your free Supabase project URL/key |
| Android/iOS native apps | `mobile/` (Capacitor config + PWA) | 📱 PWA installable today; native builds pending SDKs |

## Accounts & privacy

Accounts are **local to your browser** (demo-grade hash — see `DECISIONS.md`).
Nothing is uploaded anywhere. Use **Settings → Export backup (JSON)** to move
or back up your data; **Import** restores it on any device.

## Tests

```bash
npm test                          # 9 core-logic tests (SRS, analytics, quiz, tutor, seed, import/export)
```

UI smoke-tested end-to-end (demo login, all views, flip/grade, tutor, full quiz) — see `CHANGELOG.md`.

## Project memory (read these to resume anytime — say "Continue ArrowStudy")

`PROJECT_STATUS.md` · `IMPLEMENTATION_PLAN.md` · `DECISIONS.md` · `CHANGELOG.md` · `BLOCKERS.md`
