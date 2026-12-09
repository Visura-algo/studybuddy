# StudyBuddy — Implementation Plan (roadmap → reality)

Order matters: each phase builds on the previous. "Done" = implemented + tested + documented.

## Phase 1 — Web app core ✅ DONE (Session 1)
Local-first accounts, dashboard, calendar/tasks, syllabus tracker, Study Lab notes,
local AI Tutor, exam centre + quiz, mistake bank, spaced-repetition revision, analytics,
EN/SI/TA, dark/light, JSON backup. _Evidence: 9 core tests + UI smoke test, 0 JS errors._

## Phase 2 — Offline & mobile-web ✅ DONE (Session 1)
PWA manifest + service worker (offline after first load, installable on Android/iOS home screens),
responsive layout + mobile bottom nav. _Native store builds are Phase 5._

## Phase 3 — Browser extension ✅ capture DONE / sync pending (Session 1)
MV3 Quick Capture popup (Chrome/Edge/Firefox): save page title as task/note locally.
_To finish:_ push captures to the app via cloud sync (Phase 4).

## Phase 4 — Shared backend & cloud sync 📋 schema DONE / connection pending
Supabase schema + RLS in `backend/schema.sql`. Remaining (needs owner's free Supabase project):
1. Run schema; paste Project URL + anon key into Settings.
2. Supabase Auth replaces local accounts (game plan in `backend/README.md`).
3. Sync engine: per-record `updated_at` + soft-delete `deleted_at`, last-write-wins.
4. Security test: user A can never read user B (RLS).
5. Optional: Storage bucket for attachments.

## Phase 5 — Native apps 📱 PWA now, Capacitor next
`mobile/capacitor.config.ts` ready (same web code, `webDir: '..'`).
Android: install free Android Studio → `npx cap add android` → build & test on emulator/device.
iOS: needs macOS + Xcode + **paid** Apple Developer account → owner decision (see BLOCKERS).

## Phase 6 — Cloud AI (optional upgrade, never required)
Keep the local tutor working offline; add optional cloud LLM behind a Settings toggle
(student/parent provides their own free-tier API key). The local engine stays the fallback.

## Phase 7 — Polish backlog
- Rich-text/markdown notes, attachments, dark-schedule reminders (Web notifications API, local)
- Streak freeze / weekly goals, printable revision sheets
- Sinhala/Tamil lesson content packs for the tutor (UI translations already shipped)
- Cross-browser extension QA (Firefox `about:addons` load test)
