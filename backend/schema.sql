-- StudyBuddy — Supabase (PostgreSQL) schema. LOCAL-FIRST app: run this in a FREE
-- Supabase project when you are ready for cloud sync (see backend/README.md).
-- Security: Row Level Security is enabled on every table; users can only touch
-- their own rows (auth.uid() = user_id). Never disable RLS to "make it pass".

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  language text not null default 'en' check (language in ('en','si','ta')),
  theme text not null default 'dark' check (theme in ('dark','light')),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  color text not null default '#7c6cff',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.syllabus_units (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  topics jsonb not null default '[]'::jsonb, -- [{id,title,done}]
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  due date,
  priority text not null default 'medium' check (priority in ('high','medium','low')),
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  body text not null default '',
  tags text not null default '',
  pinned boolean not null default false,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  front text not null,
  back text not null,
  reps int not null default 0,
  lapses int not null default 0,
  interval_days int not null default 0,
  ease int not null default 250,
  due_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  title text not null,
  date date not null,
  notes text not null default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  question text not null,
  correct text not null default '',
  my_answer text not null default '',
  reason text not null default '',
  status text not null default 'open' check (status in ('open','reviewed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  minutes int not null check (minutes > 0),
  session_date date not null,
  topic text not null default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.quiz_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  score int not null,
  total int not null,
  taken_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Helpful indexes for sync queries (per-user, newest first)
create index if not exists idx_sb_tasks_user_updated    on public.tasks (user_id, updated_at);
create index if not exists idx_sb_notes_user_updated    on public.notes (user_id, updated_at);
create index if not exists idx_sb_cards_user_due        on public.flashcards (user_id, due_at);
create index if not exists idx_sb_sessions_user_date    on public.study_sessions (user_id, session_date);

-- Row Level Security: each user sees ONLY their own data.
alter table public.profiles       enable row level security;
alter table public.subjects       enable row level security;
alter table public.syllabus_units enable row level security;
alter table public.tasks          enable row level security;
alter table public.notes          enable row level security;
alter table public.flashcards     enable row level security;
alter table public.exams          enable row level security;
alter table public.mistakes       enable row level security;
alter table public.study_sessions enable row level security;
alter table public.quiz_results   enable row level security;

do $$
declare t text;
begin
  foreach t in array array['subjects','syllabus_units','tasks','notes','flashcards','exams','mistakes','study_sessions','quiz_results'] loop
    execute format('drop policy if exists "sb own rows" on public.%I;', t);
    execute format('create policy "sb own rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);', t);
  end loop;
end $$;

-- profiles uses `id` instead of `user_id`:
drop policy if exists "sb own rows" on public.profiles;
create policy "sb own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- Cloud accounts sync (added Session 2): the web app stores ONE JSON document
-- per user (its full local state: subjects/tasks/notes/cards/…) and syncs it
-- last-write-wins. Simple + robust for a single-student account across devices.
-- The granular tables above remain for a future per-record sync upgrade.
-- ---------------------------------------------------------------------------
create table if not exists public.study_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.study_state enable row level security;
drop policy if exists "sb own rows" on public.study_state;
create policy "sb own rows" on public.study_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
