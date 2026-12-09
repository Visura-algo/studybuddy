# StudyBuddy — Blockers & owner actions

Only items needing the **owner** (credentials / money / legal decisions) live here.
Everything else is handled autonomously. Nothing below blocks using the app today.

## B1 · Cloud sync needs your free Supabase project  ⟵ next step when you're ready
**Action (one-time, free, ~10 min, no card):**
1. Create a project at <https://supabase.com>
2. SQL Editor → paste `backend/schema.sql` → Run
3. Project Settings → API → copy **Project URL** + **anon public key**
4. StudyBuddy → **Settings** → paste both → Save

Then the sync client + Supabase Auth can be wired (Phase 4). Until then, everything
works locally and nothing is sent anywhere. _Never share the `service_role` key._

## B2 · iOS native app needs a PAID Apple Developer account ($99/year)
Android native builds are free (Android Studio). Decision needed only for the App Store:
either stay with the free installable PWA, or approve the Apple fee later. No action required now.

## B3 · Optional cloud AI (ChatGPT-class tutor answers)
The built-in tutor works offline today. A cloud LLM upgrade needs your own free-tier API key
from a provider — only if you want open-ended answers beyond the built-in lessons + your notes.

## Resolved / non-issues
- Paid hosting needed? **No** — any free static host (or your own PC) serves the app.
- Student data exposure? Local-first by default; RLS schema ensures per-user isolation once connected.
- Extension store fees? None for personal sideloading via Developer mode (`extension/README.md`).
