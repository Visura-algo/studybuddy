-- StudyBuddy Phase: Smart Daily Revision (2026-12-16). PERMANENT no-repeat enforcement.
-- Additive only. NOT APPLIED by this change — production application requires separate
-- explicit owner approval, a backup, and a restore rehearsal first. The client engine
-- (js/store.js usedQuestionIds/recordQuestionAssignments) enforces the same rule
-- locally/offline and syncs assignments inside study_state; this table is the
-- server-side uniqueness backstop once applied.

create table if not exists public.daily_question_assignments (
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null,
  subject text not null,
  set_date date not null,
  assigned_at timestamptz not null default now(),
  answered_at timestamptz,
  correct boolean,
  -- The permanent no-repeat guarantee lives here: one row per (user, question), ever.
  primary key (user_id, question_id)
);
create index if not exists idx_daily_assign_user_date
  on public.daily_question_assignments (user_id, set_date);

revoke all on public.daily_question_assignments from anon;
grant select, insert, update on public.daily_question_assignments to authenticated;

alter table public.daily_question_assignments enable row level security;
drop policy if exists "sb own daily assignments" on public.daily_question_assignments;
create policy "sb own daily assignments" on public.daily_question_assignments
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Atomic, idempotent assignment: returns true when newly assigned, false when the
-- question was already assigned to this user (concurrent requests converge safely).
create or replace function public.sb_assign_daily_question(p_date date, p_subject text, p_question_id text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_inserted int;
begin
  if (select auth.uid()) is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_question_id is null or btrim(p_question_id) = '' then raise exception 'question_id required' using errcode = '22023'; end if;
  insert into public.daily_question_assignments (user_id, question_id, subject, set_date)
  values ((select auth.uid()), p_question_id, p_subject, p_date)
  on conflict (user_id, question_id) do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted = 1;
end $$;
revoke all on function public.sb_assign_daily_question(date, text, text) from public;
grant execute on function public.sb_assign_daily_question(date, text, text) to authenticated;

-- Record an answer against an existing assignment row (own rows only via RLS + uid check).
create or replace function public.sb_record_daily_answer(p_question_id text, p_correct boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_count int;
begin
  if (select auth.uid()) is null then raise exception 'authentication required' using errcode = '42501'; end if;
  update public.daily_question_assignments
     set answered_at = now(), correct = p_correct
   where user_id = (select auth.uid()) and question_id = p_question_id;
  get diagnostics v_count = row_count;
  return v_count = 1;
end $$;
revoke all on function public.sb_record_daily_answer(text, boolean) from public;
grant execute on function public.sb_record_daily_answer(text, boolean) to authenticated;

-- Historical reconciliation: import a client's existing assignment ledger
-- (state.questionAssignments accumulated in study_state before this table existed)
-- so pre-migration assignments are permanently excluded server-side too.
-- Idempotent: conflicting rows are skipped. Invalid rows are skipped, never fatal.
-- Returns the number of newly inserted rows.
create or replace function public.sb_import_daily_assignments(p_rows jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_inserted int := 0;
  v_row jsonb;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then raise exception 'rows array required' using errcode = '22023'; end if;
  if jsonb_array_length(p_rows) > 5000 then raise exception 'too many rows' using errcode = '22023'; end if;
  for v_row in select value from jsonb_array_elements(p_rows) loop
    if coalesce(btrim(v_row->>'question_id'), '') = '' then continue; end if;
    insert into public.daily_question_assignments (user_id, question_id, subject, set_date, answered_at, correct)
    values (
      v_uid,
      btrim(v_row->>'question_id'),
      coalesce(nullif(btrim(v_row->>'subject'), ''), 'unknown'),
      coalesce(nullif(v_row->>'date', '')::date, current_date),
      nullif(v_row->>'answered_at', '')::timestamptz,
      case when v_row ? 'correct' then (v_row->>'correct')::boolean else null end
    )
    on conflict (user_id, question_id) do nothing;
    if found then v_inserted := v_inserted + 1; end if;
  end loop;
  return v_inserted;
end $$;
revoke all on function public.sb_import_daily_assignments(jsonb) from public;
grant execute on function public.sb_import_daily_assignments(jsonb) to authenticated;
