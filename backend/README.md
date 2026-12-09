# StudyBuddy backend — Supabase (free tier, prepared but NOT connected)

Everything works locally today (offline-first, `localStorage`). This folder is
the ready-to-use cloud layer — no credentials are stored here and none were invented.

## To connect cloud sync (one-time, ~10 minutes, free)

1. Create a free account/project at <https://supabase.com> (no card needed).
2. In the project: **SQL Editor** → paste all of `schema.sql` → Run.
3. **Project Settings → API**: copy the **Project URL** and **anon public key**.
4. In the StudyBuddy app: **Settings → paste URL + anon key → Save**.
5. Wire the sync client (see TODO below) using Supabase Auth + the tables above.
   The `anon` key is safe to expose in a browser **only because RLS is enabled** —
   never put the `service_role` key in the app.

## Data model

`profiles, subjects, syllabus_units, tasks, notes, flashcards, exams, mistakes,
study_sessions, quiz_results` — each row has `user_id`, `updated_at`, and a
soft-delete `deleted_at` for offline sync conflict handling. RLS policies in
`schema.sql` restrict every user to their own rows only.

## TODO (next backend session — needs your free Supabase project)

- [ ] Add Supabase JS client; replace local-only auth with Supabase Auth
- [ ] Push/pull sync queue using `updated_at` + `deleted_at` (last-write-wins per record)
- [ ] Storage bucket for attachments (optional)
- [ ] Run security test: user A must never read user B's rows
