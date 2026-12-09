-- StudyBuddy additive migration: admin roles, privacy-conscious activity,
-- AI request logs, audit log, admin RPCs, account suspension.
-- Idempotent where practical. Apply in Supabase SQL Editor. Owner bootstrap:
--   insert into public.admin_roles(user_id, role)
--   select id, 'owner' from auth.users where email = 'YOUR-EMAIL-HERE'
--   on conflict (user_id) do update set role = 'owner';
-- (Never auto-grants any student admin access.)

-- ---------- 1. Profiles: widen for admin user management ----------
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists email_verified boolean not null default false;
alter table public.profiles add column if not exists status text not null default 'active'
  check (status in ('active', 'suspended'));
alter table public.profiles add column if not exists level text;
alter table public.profiles add column if not exists last_login_at timestamptz;
alter table public.profiles add column if not exists created_at timestamptz not null default now();

insert into public.profiles (id, email, display_name, email_verified, last_login_at, created_at)
select u.id, u.email,
       coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1)),
       (u.email_confirmed_at is not null), u.last_sign_in_at, u.created_at
from auth.users u
on conflict (id) do update set
  email = excluded.email,
  email_verified = excluded.email_verified,
  display_name = coalesce(public.profiles.display_name, excluded.display_name),
  last_login_at = coalesce(excluded.last_login_at, public.profiles.last_login_at),
  created_at = least(public.profiles.created_at, excluded.created_at);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name, email_verified, created_at)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
          (new.email_confirmed_at is not null), new.created_at)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- 2. Roles & helpers ----------
create table if not exists public.admin_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'analyst')),
  granted_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin_user()
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.admin_roles where user_id = auth.uid());
$$;

create or replace function public.is_owner_user()
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.admin_roles where user_id = auth.uid() and role = 'owner');
$$;

create or replace function public.user_suspended(uid uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select coalesce((select status = 'suspended' from public.profiles where id = uid), false);
$$;

alter table public.admin_roles enable row level security;
drop policy if exists "sb roles own or admins read" on public.admin_roles;
create policy "sb roles own or admins read" on public.admin_roles for select
  using (user_id = auth.uid() or public.is_admin_user());
drop policy if exists "sb roles owner write" on public.admin_roles;
create policy "sb roles owner write" on public.admin_roles for insert
  with check (public.is_owner_user());
drop policy if exists "sb roles owner update" on public.admin_roles;
create policy "sb roles owner update" on public.admin_roles for update
  using (public.is_owner_user()) with check (public.is_owner_user());
drop policy if exists "sb roles owner delete" on public.admin_roles;
create policy "sb roles owner delete" on public.admin_roles for delete
  using (public.is_owner_user());

-- profiles: admins may read all (for user management); own-row policy already exists
drop policy if exists "sb admins read profiles" on public.profiles;
create policy "sb admins read profiles" on public.profiles for select
  using (public.is_admin_user());

-- ---------- 3. Privacy-conscious activity events ----------
create table if not exists public.user_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  event_type text not null check (event_type in ('sign_in', 'sign_out', 'session_completed', 'task_completed', 'ai_request', 'feature_use')),
  feature text,
  created_at timestamptz not null default now()
);
create index if not exists idx_sb_activity_user_created on public.user_activity (user_id, created_at desc);
create index if not exists idx_sb_activity_created on public.user_activity (created_at desc);
alter table public.user_activity enable row level security;
drop policy if exists "sb activity insert own" on public.user_activity;
create policy "sb activity insert own" on public.user_activity for insert
  with check (user_id = auth.uid());
drop policy if exists "sb activity select own or admins" on public.user_activity;
create policy "sb activity select own or admins" on public.user_activity for select
  using (user_id = auth.uid() or public.is_admin_user());

-- ---------- 4. AI request logs (no prompt content stored) ----------
create table if not exists public.ai_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  feature text not null default 'tutor',
  model text,
  duration_ms int,
  success boolean not null,
  error_category text,
  prompt_tokens int,
  completion_tokens int,
  total_tokens int,
  created_at timestamptz not null default now()
);
create index if not exists idx_sb_ai_created on public.ai_logs (created_at desc);
create index if not exists idx_sb_ai_user_created on public.ai_logs (user_id, created_at desc);
alter table public.ai_logs enable row level security;
drop policy if exists "sb admins read ai logs" on public.ai_logs;
create policy "sb admins read ai logs" on public.ai_logs for select
  using (public.is_admin_user());
-- no insert policy: only the Edge Function's service-role key may write logs

-- ---------- 5. Administrative audit log ----------
create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  target_user_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_sb_audit_created on public.admin_audit_log (created_at desc);
alter table public.admin_audit_log enable row level security;
drop policy if exists "sb admins read audit" on public.admin_audit_log;
create policy "sb admins read audit" on public.admin_audit_log for select
  using (public.is_admin_user());

-- ---------- 6. Suspension enforcement on synced state ----------
drop policy if exists "sb own rows" on public.study_state;
create policy "sb own rows" on public.study_state for all
  using (auth.uid() = user_id and not public.user_suspended(auth.uid()))
  with check (auth.uid() = user_id and not public.user_suspended(auth.uid()));

-- ---------- 7. Admin RPCs (role-checked inside SECURITY DEFINER functions) ----------
create or replace function public.admin_stats()
returns jsonb language plpgsql security definer set search_path = public as $$
declare result jsonb;
begin
  if not public.is_admin_user() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'verified_users', (select count(*) from public.profiles where email_verified),
    'new_today', (select count(*) from public.profiles where created_at >= date_trunc('day', now())),
    'new_week', (select count(*) from public.profiles where created_at >= now() - interval '7 days'),
    'dau', (select count(distinct user_id) from public.user_activity where created_at >= date_trunc('day', now())),
    'wau', (select count(distinct user_id) from public.user_activity where created_at >= now() - interval '7 days'),
    'mau', (select count(distinct user_id) from public.user_activity where created_at >= now() - interval '30 days'),
    'returning_users', (select count(*) from (select user_id from public.user_activity group by user_id having count(distinct created_at::date) >= 2) s),
    'total_sessions', (select coalesce(sum(case when jsonb_typeof(coalesce(state -> 'sessions', 'null'::jsonb)) = 'array' then jsonb_array_length(state -> 'sessions') else 0 end), 0) from public.study_state),
    'total_study_minutes', (select coalesce(sum(coalesce((elem ->> 'minutes')::int, 0)), 0) from public.study_state s, lateral jsonb_array_elements(case when jsonb_typeof(coalesce(s.state -> 'sessions', 'null'::jsonb)) = 'array' then s.state -> 'sessions' else '[]'::jsonb end) elem),
    'ai_requests_today', (select count(*) from public.ai_logs where created_at >= date_trunc('day', now())),
    'ai_failures_today', (select count(*) from public.ai_logs where created_at >= date_trunc('day', now()) and not success),
    'ai_requests_total', (select count(*) from public.ai_logs),
    'ai_failures_total', (select count(*) from public.ai_logs where not success),
    'ai_avg_ms', (select round(avg(duration_ms))::int from public.ai_logs where success and duration_ms is not null),
    'registrations_daily', (select coalesce(jsonb_agg(to_jsonb(x) order by x.day), '[]'::jsonb) from (
      select gs::date as day, (select count(*) from public.profiles p where p.created_at::date = gs::date) as count
      from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') gs) x),
    'ai_daily', (select coalesce(jsonb_agg(to_jsonb(x) order by x.day), '[]'::jsonb) from (
      select gs::date as day,
        (select count(*) from public.ai_logs l where l.created_at::date = gs::date) as total,
        (select count(*) from public.ai_logs l where l.created_at::date = gs::date and l.success) as ok,
        (select count(*) from public.ai_logs l where l.created_at::date = gs::date and not l.success) as failed
      from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') gs) x),
    'ai_by_feature', (select coalesce(jsonb_agg(to_jsonb(s) order by s.total desc), '[]'::jsonb) from (
      select feature, count(*)::int as total, count(*) filter (where success)::int as ok from public.ai_logs group by feature) s),
    'ai_by_model', (select coalesce(jsonb_agg(to_jsonb(s) order by s.total desc), '[]'::jsonb) from (
      select coalesce(model, '(unknown)') as model, count(*)::int as total, count(*) filter (where success)::int as ok from public.ai_logs group by model) s),
    'ai_by_error', (select coalesce(jsonb_agg(to_jsonb(s) order by s.total desc), '[]'::jsonb) from (
      select coalesce(error_category, '(none)') as category, count(*)::int as total from public.ai_logs where not success group by error_category) s)
  ) into result;
  return result;
end;
$$;

create or replace function public.admin_set_status(target uuid, suspended boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  -- Analysts are read-only: only owner/admin may change account status
  if not exists (select 1 from public.admin_roles where user_id = auth.uid() and role in ('owner', 'admin')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.profiles
    set status = case when suspended then 'suspended' else 'active' end, updated_at = now()
    where id = target;
  if not found then raise exception 'user not found' using errcode = 'P0002'; end if;
  insert into public.admin_audit_log (actor_id, action, target_user_id, details)
  values (auth.uid(), case when suspended then 'user_suspend' else 'user_restore' end, target,
          jsonb_build_object('status', case when suspended then 'suspended' else 'active' end));
  return true;
end;
$$;

create or replace function public.admin_set_role(target uuid, new_role text)
returns boolean language plpgsql security definer set search_path = public as $$
declare existing text;
begin
  if not public.is_owner_user() then raise exception 'forbidden: owner only' using errcode = '42501'; end if;
  if new_role is not null and new_role not in ('owner', 'admin', 'analyst') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  select role into existing from public.admin_roles where user_id = target;
  if new_role is null then
    if existing = 'owner' and (select count(*) from public.admin_roles where role = 'owner') <= 1 then
      raise exception 'cannot remove the last owner' using errcode = '22023';
    end if;
    delete from public.admin_roles where user_id = target;
  else
    insert into public.admin_roles (user_id, role, granted_by, updated_at)
    values (target, new_role, auth.uid(), now())
    on conflict (user_id) do update set role = excluded.role, granted_by = excluded.granted_by, updated_at = now();
  end if;
  insert into public.admin_audit_log (actor_id, action, target_user_id, details)
  values (auth.uid(), case when new_role is null then 'role_revoked' else 'role_granted' end, target,
          jsonb_build_object('role', coalesce(new_role, '(none)')));
  return true;
end;
$$;

create or replace function public.admin_delete_user(target uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner_user() then raise exception 'forbidden: owner only' using errcode = '42501'; end if;
  if target = auth.uid() then raise exception 'cannot delete your own account' using errcode = '22023'; end if;
  insert into public.admin_audit_log (actor_id, action, target_user_id, details)
  values (auth.uid(), 'user_delete', target, '{}'::jsonb);
  delete from auth.users where id = target;
  return true;
end;
$$;

revoke execute on function public.admin_stats() from public;
revoke execute on function public.admin_set_status(uuid, boolean) from public;
revoke execute on function public.admin_set_role(uuid, text) from public;
revoke execute on function public.admin_delete_user(uuid) from public;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.admin_set_status(uuid, boolean) to authenticated;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
grant execute on function public.is_admin_user() to authenticated;
grant execute on function public.is_owner_user() to authenticated;
grant execute on function public.user_suspended(uuid) to authenticated;

-- Column-level protection: students may update their own display fields but
-- NEVER status/email_verified/email (prevents self-unsuspension via REST).
revoke update on public.profiles from authenticated;
grant update (display_name, language, theme, level, last_login_at, updated_at) on public.profiles to authenticated;
