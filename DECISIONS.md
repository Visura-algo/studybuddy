# StudyX — Decisions Log

## D1 · Local-first, zero paid services (Session 1)
All features work offline in `localStorage` with a sync-ready data model
(`id`, `updated_at`, soft deletes in the SQL schema). Cloud is an upgrade, not a requirement.
_Rationale: owner constraint "NO PAID SUBSCRIPTIONS"; app must never depend on a server to be useful._

## D2 · Vanilla HTML/CSS/JS, no framework, no build step
`index.html` + `styles.css` + `js/store.js` (pure logic, UMD for Node tests) + `js/app.js` (UI) + `js/i18n.js`.
_Rationale: runs from any static host or file, trivially wrapped by Capacitor, testable today._
_Trade-off: more manual DOM code — acceptable at this size; framework migration is a later, optional step._

## D3 · Local accounts are demo-grade only
Password "hash" in `store.js` is a simple djb2 — explicitly labelled NOT secure.
Real auth = Supabase Auth (Phase 4). Never present local accounts as production security.

## D4 · AI Tutor = on-device engine first
Rule-based lessons + the student's own notes (search/summarise), deterministic and testable.
Cloud LLM is Phase 6 behind a user-supplied free-tier key. The app must not invent credentials
or send student data anywhere by default.

## D5 · Spaced repetition = SM-2-style (Again/Good/Easy)
Again → re-show in 10 min; Good → 1d → 3d → interval×ease; Easy → bigger jump + ease boost.
Implemented/pure-tested in `store.js` (`srsGrade`), mirrored by the SQL columns
(`reps`, `lapses`, `interval_days`, `ease`, `due_at`).

## D6 · PWA first for mobile; Capacitor config shipped, native builds deferred
Users can install on Android/iOS home screens today for free. Native stores need SDKs
(Android Studio free; iOS needs paid Apple account) — owner decision in `BLOCKERS.md`.

## D7 · Supabase + RLS as the backend target
Free tier suffices; RLS policies (`auth.uid() = user_id`) in `backend/schema.sql` are the
security boundary. Anon key may live in the client **because** RLS is on; the `service_role`
key must never ship in the app.

## D8 · Raw user content is displayed escaped; no innerHTML of untrusted text
`esc()` in `app.js` for all rendered user strings (XSS hygiene for notes/titles).

## D9 · Demo account ships with seed data
`demo@studyx.local` one-click demo (seeded relative to "today" so streaks/charts are alive).
Real sign-up starts empty; teachers/students can load demo data from Settings on demand.

## D10 · Current scope is the website only (owner decision, 2026-12-09)
"Build the web site now; add the cloud and the app later." All effort goes to the
website in the project root. `backend/`, `mobile/` and extension sync are parked —
kept on disk, not deleted, not worked on — until the owner explicitly re-opens them.

## D11 · Cloud accounts reopened (owner request, Session 2)
Owner asked for real sign-up that works on every device ("i need that"). Implementation:
Supabase Auth (email/password) + one JSON document per user in `study_state`
(last-write-wins, see schema.sql) synced from the existing local-first state.
Local/demo mode remains the offline fallback. Anon key ships in `js/config.js`
(public client key, safe because RLS restricts rows to their owner — D7).

## D12 · AI Tutor fixed: much bigger built-in lessons + optional cloud AI (owner request, Session 2)
Owner reported the tutor useless ("fix the ai") — it only knew ~10 topics and dead-ended otherwise
(verified: chemistry pH, ICT CPU, % and speed calculations, digestion, voltage all fell back).
Fix: (a) built-in lessons expanded across all five subjects, (b) numeric solvers for "% of N" and
speed=distance÷time, (c) answers from the student's own flashcards, (d) a topic-menu fallback.
Plus optional true cloud AI: OpenAI-compatible endpoints (Groq/OpenAI/OpenRouter/custom) with the
user's own API key stored ONLY in device settings (stripped by sanitizeForCloud, never in git).
Without a key everything above works fully offline.
Validated by a generated 1,000-question check (200/subject, blank state, watched live in
`tutor-check.html`): 201/1000 → 1000/1000 after lesson expansion + substring-key fixes
(keywords are matched by substring, so short keys like `exam`, `ratio`, `graph`, `cli`, `rust`,
`memor`, `fraction of` hijack unrelated questions — prefer distinctive/phrase keys).
`tutor-coverage.js` guards this in `npm test`. Note: generated phrasings use syllabus topic names,
so real-world phrasing variety still benefits from the optional cloud AI.
Followed by a 100-conversation check (greeting → topic → follow-up, 5 greeting variants):
87/100 initially — all failures were "example" follow-ups returning only a lesson's first sentence.
Fix: `tutorAnswer(question, state, context)` resolves follow-ups against the previous question and
picks the most relevant lesson sentence (length-weighted, stem-aware scoring); greeting+question
combined now answers the question. Result 100/100 conversations (300/300 turns), watched live in
`tutor-conversations.html`.

## D14 · UI redesign in place; deployment gated (owner spec, Session 3)
Evolve the existing vanilla app (no framework rewrite yet): StudyBuddy branding/logo/tokens,
grouped Lucide nav, redesigned dashboard, onboarding, real Focus timer, separate `home.html`
public homepage. Liquid-glass tokens applied via `.panel/.glass/.glass-strong` without forcing
layouts. Timer text must fit inside the ring (measured). Implemented + tested LOCALLY only —
no push/deploy until owner approves publishing (spec Part 18). Deployed 2026-12-10 on owner
approval ("deploy"); GitHub repo renamed `studyx` → `studybuddy` for the clean Pages address.
Root swap (owner approved): `/` serves the public homepage, the app lives at `/app.html`
(same origin → localStorage/Supabase sessions preserved), manifest start_url points to the app,
SW navigation cache is path-aware so homepage/app don't overwrite each other.

## D16 · Curriculum Hub architecture (Session 3)
Catalogue (names/categories/streams from the owner-supplied lists) lives in `js/curriculum-data.js`
marked pending-verification against the current DoE year — never presented as official syllabus
content. Official chapters/topics will live in `syllabus_*` tables, added only from verified
NIE/DoE documents via the admin review flow (pending → owner-published verified). Student progress
stays on existing synced topics (status/confidence/difficult/note/lastStudied, `done` mirrored),
so no data migration and no split-brain progress tables.

## D17 · Dashboard v2 reference match (owner spec, Session 3)
Desktop + mobile dashboards rebuilt in place (same DOM/data, responsive re-layout):
ocean-blue/cyan tokens (#081521/#102334/#163047, brand #1769D2→#00B8D9), Inter, reference-matched
welcome band, 4 overview stat cards (real overall %, topics, hours, streak), SVG study-overview
(this/last week), Today's Focus from real syllabus, Upcoming Deadlines timeline, subject rings,
quick tools, motivation card. Sidebar primary group follows the reference order with a "More"
group preserving every existing destination; mobile gets header + 4-item bottom nav
(Home/Syllabus/Revision/Settings). Themes: Light/Dark/System persisted + flash-free init.
Notifications are computed from real tasks/exams/cards/weak topics (no fake data, no premium upsell). Hub is a new SPA view in the existing app.

## D15 · Launch readiness: password reset + privacy page (Session 3)
Owner approved publishing after a readiness check. Added Supabase password-reset flow
(forgot form → email link → recovery landing shows set-password form instead of auto-entering
the app; recovery captured before supabase-js clears the URL) and a homepage Privacy section
(honest data/AI/no-ads/export summary, contact via GitHub issues). Supabase Auth redirect
allowlist must include the deployed /app.html URL (dashboard config, verified in QA).

## D13 · Cloud AI via server proxy — users never enter a key (owner request, Session 2)
Embedding a Groq key in frontend code would leak it to anyone viewing page source (quota abuse,
revocation). Instead: Supabase Edge Function `tutor-ai` (`supabase/functions/tutor-ai/index.ts`)
holds `GROQ_API_KEY` as a server secret, requires a valid signed-in StudyX JWT, and forwards to
Groq. Frontend tries the proxy first for logged-in users; personal-key mode remains as fallback.
Activation needs the owner's own Groq account key pasted into Supabase secrets (never into git/chat).
ACTIVATED & verified: owner created a free Groq key and pasted it into Supabase secrets themselves
(agent never saw it); function deployed as `tutor-ai`. Groq retired `llama-3.3-70b-versatile` and
`llama-3.1-8b-instant` (model_not_found, Dec 2026) — function now defaults to `openai/gpt-oss-120b`
with model_not_found fallbacks. Direct tests: logged-in → 200 answer; anonymous → 401.
