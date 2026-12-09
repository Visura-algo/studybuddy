-- StudyBuddy additive migration: official curriculum documents & admin review.
-- IMPORTANT: no syllabus content is seeded here. Official chapter/topic data
-- must be extracted from verified NIE/DoE documents by admins (status flow:
-- pending -> verified (owner) -> archived). Student progress stays in the
-- synced study_state topics (status/confidence/difficult/note/lastStudied),
-- so there is deliberately NO parallel student-progress table to split-brain.

create table if not exists public.syllabus_documents (
  id uuid primary key default gen_random_uuid(),
  subject_slug text not null,
  level text not null check (level in ('OL', 'AL')),
  version_year int,
  title text not null,
  source_url text,
  language text not null default 'en' check (language in ('en', 'si', 'ta')),
  status text not null default 'pending' check (status in ('pending', 'verified', 'archived')),
  uploaded_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_sb_docs_slug_status on public.syllabus_documents (subject_slug, status);
create index if not exists idx_sb_docs_level_status on public.syllabus_documents (level, status);

create table if not exists public.syllabus_chapters (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.syllabus_documents (id) on delete cascade,
  subject_slug text not null,
  title text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_sb_chapters_doc_order on public.syllabus_chapters (document_id, sort_order);

create table if not exists public.syllabus_topics (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.syllabus_chapters (id) on delete cascade,
  document_id uuid not null references public.syllabus_documents (id) on delete cascade,
  title text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_sb_topics_chapter_order on public.syllabus_topics (chapter_id, sort_order);

create table if not exists public.syllabus_learning_outcomes (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.syllabus_topics (id) on delete cascade,
  outcome text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.curriculum_change_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  subject_slug text,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_sb_currlog_created on public.curriculum_change_logs (created_at desc);

create or replace function public.doc_is_verified(doc uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.syllabus_documents where id = doc and status = 'verified');
$$;
create or replace function public.chapter_doc_is_verified(chapter uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.syllabus_chapters c
    join public.syllabus_documents d on d.id = c.document_id
    where c.id = chapter and d.status = 'verified');
$$;
create or replace function public.topic_doc_is_verified(topic uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.syllabus_topics t
    join public.syllabus_documents d on d.id = t.document_id
    where t.id = topic and d.status = 'verified');
$$;

alter table public.syllabus_documents enable row level security;
alter table public.syllabus_chapters enable row level security;
alter table public.syllabus_topics enable row level security;
alter table public.syllabus_learning_outcomes enable row level security;
alter table public.curriculum_change_logs enable row level security;

-- Documents: anyone signed in may read VERIFIED docs; admins read all;
-- inserts start life as 'pending' unless owner; only owner may set verified/archived via update policy check.
drop policy if exists "sb docs select" on public.syllabus_documents;
create policy "sb docs select" on public.syllabus_documents for select
  using (status = 'verified' or public.is_admin_user());
drop policy if exists "sb docs insert pending" on public.syllabus_documents;
create policy "sb docs insert pending" on public.syllabus_documents for insert
  with check (public.is_admin_user() and (status = 'pending' or public.is_owner_user()));
drop policy if exists "sb docs update" on public.syllabus_documents;
create policy "sb docs update" on public.syllabus_documents for update
  using (public.is_admin_user())
  with check (public.is_admin_user() and (status = 'pending' or public.is_owner_user()));
drop policy if exists "sb docs delete owner" on public.syllabus_documents;
create policy "sb docs delete owner" on public.syllabus_documents for delete
  using (public.is_owner_user());

-- Chapters/topics/outcomes: verified docs are readable by signed-in students; writes are admin-only.
drop policy if exists "sb chapters select" on public.syllabus_chapters;
create policy "sb chapters select" on public.syllabus_chapters for select
  using (public.is_admin_user() or public.doc_is_verified(document_id));
drop policy if exists "sb chapters write" on public.syllabus_chapters;
create policy "sb chapters write" on public.syllabus_chapters for insert
  with check (public.is_admin_user());
drop policy if exists "sb chapters update" on public.syllabus_chapters;
create policy "sb chapters update" on public.syllabus_chapters for update
  using (public.is_admin_user()) with check (public.is_admin_user());
drop policy if exists "sb chapters delete" on public.syllabus_chapters;
create policy "sb chapters delete" on public.syllabus_chapters for delete
  using (public.is_admin_user());

drop policy if exists "sb topics select" on public.syllabus_topics;
create policy "sb topics select" on public.syllabus_topics for select
  using (public.is_admin_user() or public.topic_doc_is_verified(id));
drop policy if exists "sb topics write" on public.syllabus_topics;
create policy "sb topics write" on public.syllabus_topics for insert
  with check (public.is_admin_user());
drop policy if exists "sb topics update" on public.syllabus_topics;
create policy "sb topics update" on public.syllabus_topics for update
  using (public.is_admin_user()) with check (public.is_admin_user());
drop policy if exists "sb topics delete" on public.syllabus_topics;
create policy "sb topics delete" on public.syllabus_topics for delete
  using (public.is_admin_user());

drop policy if exists "sb outcomes select" on public.syllabus_learning_outcomes;
create policy "sb outcomes select" on public.syllabus_learning_outcomes for select
  using (public.is_admin_user() or public.topic_doc_is_verified(topic_id));
drop policy if exists "sb outcomes write" on public.syllabus_learning_outcomes;
create policy "sb outcomes write" on public.syllabus_learning_outcomes for insert
  with check (public.is_admin_user());
drop policy if exists "sb outcomes update" on public.syllabus_learning_outcomes;
create policy "sb outcomes update" on public.syllabus_learning_outcomes for update
  using (public.is_admin_user()) with check (public.is_admin_user());
drop policy if exists "sb outcomes delete" on public.syllabus_learning_outcomes;
create policy "sb outcomes delete" on public.syllabus_learning_outcomes for delete
  using (public.is_admin_user());

drop policy if exists "sb currlog select" on public.curriculum_change_logs;
create policy "sb currlog select" on public.curriculum_change_logs for select
  using (public.is_admin_user());
drop policy if exists "sb currlog insert own" on public.curriculum_change_logs;
create policy "sb currlog insert own" on public.curriculum_change_logs for insert
  with check (public.is_admin_user() and actor_id = auth.uid());

grant execute on function public.doc_is_verified(uuid) to authenticated;
grant execute on function public.chapter_doc_is_verified(uuid) to authenticated;
grant execute on function public.topic_doc_is_verified(uuid) to authenticated;

select table_name from information_schema.tables where table_schema = 'public' order by 1;
