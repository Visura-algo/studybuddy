# StudyBuddy — Technical Architecture

_Status: describes the shipped system at audit (2026-12-10) and the incremental target. Companion: `EXISTING_PROJECT_AUDIT.md`._

## Current (shipping) architecture
```
Browser (GitHub Pages, static)
├─ index.html ── app shell: auth screen + SPA views (js/app.js)
│   ├─ js/store.js      pure logic (state, SRS, quiz, tutor, analytics) — Node-testable, UMD
│   ├─ js/i18n.js       EN/SI/TA dictionaries (window.sbT, EN fallback)
│   ├─ js/config.js     PUBLIC Supabase URL + anon key (RLS-protected)
│   └─ Supabase JS (CDN) → Auth (email/password) + PostgREST
├─ sw.js                app-shell cache (network-first navigation, cache-first assets)
├─ home.html            public marketing homepage (added in redesign; becomes / route at deployment gate)
├─ extension/           MV3 Quick Capture → chrome.storage.local (sync pending)
└─ tutor-check.html / tutor-conversations.html   visible QA runners
        │
Supabase (free project, Singapore)
├─ Postgres: study_state (JSON per user, RLS) + granular tables (schema.sql, future per-record sync)
├─ Auth: email/password (confirmation OFF for instant classroom use)
└─ Edge Function tutor-ai: verifies user JWT → forwards to Groq with GROQ_API_KEY secret
        │
Groq (openai/gpt-oss-120b + fallbacks) — server-side only
```
Data flow: every mutation → `save()` → localStorage immediately (offline-first) → debounced upsert to
`study_state` when logged in via cloud. On login, remote state wins, else local cache, else defaults
(+ `ensureDefaultSubjects` migration). Demo mode is local-only by design.

## Target architecture (incremental, per audit §3 — no big-bang rewrite)
| Layer | Now | Target | Trigger to move |
|---|---|---|---|
| Web | Vanilla SPA + Pages | Next.js/React/TS (apps/web) | When routing/SEO/mobile parity outweigh churn; parity = existing suites |
| Shared logic | `js/store.js` (UMD) | `packages/shared-logic` + shared-types | When mobile/extension need it (2nd consumer) |
| Mobile | Installable PWA | Expo/React Native (apps/mobile) | After web Phase 5 polish; Android first (free), iOS needs paid account |
| Extension | MV3 vanilla | WXT/TS (apps/extension) | When workspace-sync API exists |
| DB | `study_state` JSON + unused granular tables | Per-record tables + sync_operations queue | When concurrent-edit conflicts or scale demand it |
| Offline | localStorage + SW shell | IndexedDB/Dexie (web), SQLite (mobile), op-ID sync queue | Part 11 phase |
| Docs/storage | Notes as text | Supabase Storage documents + extraction jobs | AI Study Lab PDF/image phase |
| AI | Edge proxy → Groq, built-in tutor fallback | Provider-independent ai-engine service w/ usage tracking | When 2nd provider needed |

## Security invariants (already true, keep true)
- No provider/service keys in frontend code or git (anon key only; RLS gates rows).
- Edge Function requires valid user JWT; anonymous calls get 401.
- `sanitizeForCloud()` strips manual AI/Supabase keys from synced state.
- `.gitignore` blocks backup exports (`studyx-backup*.json`) which may contain settings.
- Backups export/import is user-initiated; account deletion = dashboard Auth delete + cascade (documented, owner-run).

## Testing strategy (existing, keep green as parity harness)
`npm test` = core logic (11) + tutor coverage (1000 questions). Plus: jsdom UI smoke (demo login,
all views, flashcard grade, tutor, quiz), live browser checks (themes, tutor conversations,
cloud AI + auth gate), visible runners (`tutor-check.html`, `tutor-conversations.html`).
