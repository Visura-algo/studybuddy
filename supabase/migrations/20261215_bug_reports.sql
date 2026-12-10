-- StudyBuddy additive migration: beta bug reports.
-- Students submit via the sb_submit_bug RPC (server validates auth, stamps the
-- owner id from the session — a client can never file as someone else).
-- Rows are readable only by their owner (and admins via the dashboard SQL role).

create table if not exists public.bug_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  email text not null default '',
  page text not null default '',
  message text not null check (char_length(message) between 4 and 4000),
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_sb_bugs_user_created on public.bug_reports (user_id, created_at desc);

alter table public.bug_reports enable row level security;
revoke all on public.bug_reports from public, anon, authenticated;
grant select, insert on public.bug_reports to authenticated;

drop policy if exists "sb bug reports own read" on public.bug_reports;
create policy "sb bug reports own read" on public.bug_reports for select to authenticated
  using (user_id = auth.uid());
drop policy if exists "sb bug reports own insert" on public.bug_reports;
create policy "sb bug reports own insert" on public.bug_reports for insert to authenticated
  with check (user_id = auth.uid());

create or replace function public.sb_submit_bug(p_page text, p_message text, p_extra jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_email text := '';
  v_id uuid;
begin
  if v_user is null then raise exception 'authentication required'; end if;
  if p_message is null or char_length(trim(p_message)) < 4 then raise exception 'message too short'; end if;
  select coalesce(email, '') into v_email from public.profiles where id = v_user;
  insert into public.bug_reports (user_id, email, page, message, extra)
  values (v_user, v_email, left(coalesce(p_page, ''), 300), left(trim(p_message), 4000), coalesce(p_extra, '{}'::jsonb))
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'ok', true);
end $$;

revoke execute on function public.sb_submit_bug(text, text, jsonb) from public;
grant execute on function public.sb_submit_bug(text, text, jsonb) to authenticated;
