-- StudyBuddy Phase C1/E (2026-12-16): typed academic profile, Paper Hub metadata,
-- moderated Community. ADDITIVE ONLY — no existing columns/tables/policies are dropped
-- or altered destructively. NOT APPLIED by this change: production application requires
-- a separate explicit owner approval, a backup, and a restore rehearsal first.
-- Private study data stays in public.study_state (see 20261210/20261214); these tables
-- cover only shared/validated data (academic attributes, papers, community).

-- ============ Typed academic profile (additive columns on public.profiles) ============
alter table public.profiles
  add column if not exists first_name text,
  add column if not exists last_name text,
  add column if not exists grade smallint,
  add column if not exists school_name text,
  add column if not exists school_visibility text not null default 'private'
    check (school_visibility in ('private', 'public')),
  add column if not exists medium text check (medium in ('en', 'si', 'ta')),
  add column if not exists exam_year smallint,
  add column if not exists stream text,
  add column if not exists registration_status text not null default 'incomplete'
    check (registration_status in ('incomplete', 'subjects_pending', 'complete'));

-- Grade/level consistency is enforced by the database, not only the UI.
alter table public.profiles drop constraint if exists profiles_grade_level_check;
alter table public.profiles add constraint profiles_grade_level_check check (
  (level is null and grade is null)
  or (level = 'O/L' and grade in (9, 10, 11))
  or (level = 'A/L' and grade in (12, 13))
  or (level is null and grade in (9, 10, 11, 12, 13))
);

-- ============ A/L main-subject selections (ordered, archived — never deleted) ============
create table if not exists public.academic_subject_selections (
  user_id uuid not null references auth.users (id) on delete cascade,
  catalogue_id text not null,               -- mirrors SB_Curriculum.byId key (static catalogue)
  position smallint not null check (position between 1 and 3),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  primary key (user_id, catalogue_id, position)
);
create unique index if not exists uq_active_selection_subject
  on public.academic_subject_selections (user_id, catalogue_id) where status = 'active';
create unique index if not exists uq_active_selection_position
  on public.academic_subject_selections (user_id, position) where status = 'active';
create index if not exists idx_selections_user on public.academic_subject_selections (user_id);

alter table public.academic_subject_selections enable row level security;
drop policy if exists "sb own selections" on public.academic_subject_selections;
create policy "sb own selections" on public.academic_subject_selections
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ============ Paper Hub metadata (link-out first; no unlicensed hosting) ============
create table if not exists public.papers (
  id uuid primary key default gen_random_uuid(),
  level text not null check (level in ('OL', 'AL')),
  grade smallint,
  catalogue_id text,                        -- SB_Curriculum id when known
  subject text not null,
  year int,
  medium text check (medium in ('en', 'si', 'ta')),
  category text not null default 'official'
    check (category in ('official', 'model', 'provincial', 'school', 'marking', 'prototype', 'syllabus', 'textbook')),
  title text not null,
  source_name text not null,
  source_url text not null,
  file_url text,                            -- only for rights_status in (official, licensed)
  rights_status text not null default 'external_link_only'
    check (rights_status in ('official', 'licensed', 'external_link_only', 'unknown', 'restricted', 'removed')),
  status text not null default 'pending' check (status in ('pending', 'verified', 'unavailable')),
  verified_by uuid references auth.users (id),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_papers_filter on public.papers (level, subject, year, medium, category);
alter table public.papers enable row level security;
drop policy if exists "sb papers public read verified" on public.papers;
create policy "sb papers public read verified" on public.papers
  for select to anon, authenticated using (status = 'verified' and rights_status <> 'removed');
drop policy if exists "sb papers admin write" on public.papers;
create policy "sb papers admin write" on public.papers
  for all to authenticated using (public.is_admin_user()) with check (public.is_admin_user());

-- ============ Community (moderated, privacy-first; NO direct messages) ============
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'General'
    check (category in ('School', 'Class', 'O/L', 'A/L', 'A/L subject', 'Study', 'General')),
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  owner_id uuid not null references auth.users (id) on delete cascade,
  rules_text text not null default '',
  status text not null default 'active' check (status in ('active', 'removed')),
  created_at timestamptz not null default now()
);
create table if not exists public.group_memberships (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'mod', 'member')),
  status text not null default 'member' check (status in ('member', 'requested', 'suspended', 'left')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists idx_memberships_user on public.group_memberships (user_id);
create index if not exists idx_memberships_group_status on public.group_memberships (group_id, status);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  paper_id uuid references public.papers (id) on delete set null,
  status text not null default 'visible' check (status in ('visible', 'removed')),
  created_at timestamptz not null default now()
);
create index if not exists idx_posts_group_created on public.posts (group_id, created_at desc);
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  status text not null default 'visible' check (status in ('visible', 'removed')),
  created_at timestamptz not null default now()
);
create table if not exists public.reactions (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'like' check (kind in ('like')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, kind)
);
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment', 'group', 'user')),
  target_id uuid,
  reason text not null default '',
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at timestamptz not null default now()
);
create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references auth.users (id) on delete cascade,
  group_id uuid references public.groups (id) on delete set null,
  target_type text, target_id uuid,
  action text not null check (action in ('remove', 'warn', 'suspend', 'unsuspend', 'remove_group', 'dismiss')),
  reason text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

-- Membership helpers: SECURITY DEFINER with pinned search_path breaks the
-- groups <-> memberships policy recursion (Supabase RLS guidance pattern).
create schema if not exists private;
create or replace function private.is_group_member(gid uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (select 1 from public.group_memberships
    where group_id = gid and user_id = (select auth.uid()) and status = 'member');
$$;
create or replace function private.is_group_mod(gid uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (select 1 from public.group_memberships
    where group_id = gid and user_id = (select auth.uid()) and status = 'member' and role in ('owner', 'mod'));
$$;
revoke all on function private.is_group_member(uuid) from public;
revoke all on function private.is_group_mod(uuid) from public;
grant usage on schema private to authenticated;
grant execute on function private.is_group_member(uuid) to authenticated;
grant execute on function private.is_group_mod(uuid) to authenticated;

-- Grant hygiene (Supabase RLS guidance): new public tables may arrive with default
-- privileges for anon/authenticated. Revoke, then grant least-privilege per role.
revoke all on public.groups, public.group_memberships, public.posts, public.comments,
  public.reactions, public.reports, public.moderation_actions, public.user_blocks,
  public.academic_subject_selections from anon;
grant select, insert, update, delete on public.groups to authenticated;
grant select, insert, update on public.group_memberships to authenticated;
grant select, insert, update on public.posts to authenticated;
grant select, insert, update on public.comments to authenticated;
grant select, insert, delete on public.reactions to authenticated;
grant select, insert, update on public.reports to authenticated;
grant select, insert on public.moderation_actions to authenticated;
grant select, insert, update, delete on public.user_blocks to authenticated;
grant select, insert, update, delete on public.academic_subject_selections to authenticated;
revoke all on public.papers from anon, authenticated;
grant select on public.papers to anon, authenticated;
grant insert, update, delete on public.papers to authenticated;

alter table public.groups enable row level security;
alter table public.group_memberships enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.user_blocks enable row level security;

drop policy if exists "sb groups read public or member" on public.groups;
create policy "sb groups read public or member" on public.groups for select to authenticated
  using (status = 'active' and (visibility = 'public' or (select private.is_group_member(id)) or public.is_admin_user()));
drop policy if exists "sb groups insert own" on public.groups;
create policy "sb groups insert own" on public.groups for insert to authenticated
  with check (owner_id = (select auth.uid()));
drop policy if exists "sb groups update owner or admin" on public.groups;
create policy "sb groups update owner or admin" on public.groups for update to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin_user())
  with check (owner_id = (select auth.uid()) or public.is_admin_user());

drop policy if exists "sb memberships read own or mods" on public.group_memberships;
create policy "sb memberships read own or mods" on public.group_memberships for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_group_mod(group_id)) or public.is_admin_user());
-- R1 fix: nobody can self-assign owner/moderator. Self-insert is role='member' only
-- ('member' for public groups, 'requested' for private groups). Moderators may add
-- others but never grant 'owner'; ownership transfer is admin/owner-only (trigger below).
drop policy if exists "sb memberships insert own or mods" on public.group_memberships;
create policy "sb memberships insert self" on public.group_memberships for insert to authenticated
  with check (
    user_id = (select auth.uid()) and role = 'member' and (
      (status = 'member' and exists (select 1 from public.groups g where g.id = group_id and g.visibility = 'public'))
      or (status = 'requested' and exists (select 1 from public.groups g where g.id = group_id and g.visibility = 'private'))
    ));
create policy "sb memberships insert by mods" on public.group_memberships for insert to authenticated
  with check ((select private.is_group_mod(group_id)) and role <> 'owner');

-- Defence in depth: BEFORE triggers enforce role/transition rules even if a policy is loosened.
create or replace function public.guard_membership_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.role()) = 'service_role' then return new; end if;
  if new.user_id = (select auth.uid()) then
    if new.role <> 'member' then raise exception 'cannot self-assign a role' using errcode = '42501'; end if;
  elsif not ((select private.is_group_mod(new.group_id)) or public.is_admin_user()) then
    raise exception 'only moderators/owners may add other members' using errcode = '42501';
  elsif new.role = 'owner' and not (public.is_admin_user() or exists (select 1 from public.groups g where g.id = new.group_id and g.owner_id = (select auth.uid()))) then
    raise exception 'only the group owner or an admin may grant ownership' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists trg_guard_membership_insert on public.group_memberships;
create trigger trg_guard_membership_insert before insert on public.group_memberships
  for each row execute function public.guard_membership_insert();

create or replace function public.guard_membership_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.role()) = 'service_role' then return new; end if;
  if public.is_admin_user() or (select private.is_group_mod(new.group_id)) then
    if new.role = 'owner' and old.role <> 'owner'
       and not (public.is_admin_user() or exists (select 1 from public.groups g where g.id = new.group_id and g.owner_id = (select auth.uid()))) then
      raise exception 'only the group owner or an admin may transfer ownership' using errcode = '42501';
    end if;
    if old.role = 'owner' and new.role <> 'owner' and not public.is_admin_user()
       and not exists (select 1 from public.groups g where g.id = new.group_id and g.owner_id = (select auth.uid())) then
      raise exception 'the owner role can only be changed by an admin or the owner' using errcode = '42501';
    end if;
    return new;
  end if;
  -- Ordinary member self-service: role and identity immutable; status may only move to 'left'.
  if new.user_id = old.user_id and new.user_id = (select auth.uid()) then
    if new.role <> old.role or new.group_id <> old.group_id then
      raise exception 'members cannot change their role' using errcode = '42501';
    end if;
    if new.status <> old.status and new.status <> 'left' then
      raise exception 'members may only leave (status=left)' using errcode = '42501';
    end if;
    return new;
  end if;
  raise exception 'not authorised to update this membership' using errcode = '42501';
end $$;
drop trigger if exists trg_guard_membership_update on public.group_memberships;
create trigger trg_guard_membership_update before update on public.group_memberships
  for each row execute function public.guard_membership_update();

-- R1 fix: creating a group also creates the owner's membership row, so
-- is_group_member(owner) is true and the owner can post in their own group.
create or replace function public.create_owner_membership()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.group_memberships (group_id, user_id, role, status)
  values (new.id, new.owner_id, 'owner', 'member')
  on conflict (group_id, user_id) do nothing;
  return new;
end $$;
drop trigger if exists trg_create_owner_membership on public.groups;
create trigger trg_create_owner_membership after insert on public.groups
  for each row execute function public.create_owner_membership();
drop policy if exists "sb memberships update own or mods" on public.group_memberships;
create policy "sb memberships update own or mods" on public.group_memberships for update to authenticated
  using (user_id = (select auth.uid()) or (select private.is_group_mod(group_id)))
  with check (user_id = (select auth.uid()) or (select private.is_group_mod(group_id)));

drop policy if exists "sb posts read member" on public.posts;
create policy "sb posts read member" on public.posts for select to authenticated
  using (status = 'visible' and ((select private.is_group_member(group_id)) or public.is_admin_user()));
drop policy if exists "sb posts insert member" on public.posts;
create policy "sb posts insert member" on public.posts for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.is_group_member(group_id)));
-- R1 fix: authors may edit their own visible posts only (cannot resurrect a
-- moderator-removed post); moderators/admins may set any status.
drop policy if exists "sb posts update author or mod" on public.posts;
create policy "sb posts update author" on public.posts for update to authenticated
  using (author_id = (select auth.uid()) and status = 'visible')
  with check (author_id = (select auth.uid()) and status = 'visible');
create policy "sb posts update mod or admin" on public.posts for update to authenticated
  using ((select private.is_group_mod(group_id)) or public.is_admin_user())
  with check ((select private.is_group_mod(group_id)) or public.is_admin_user());

drop policy if exists "sb comments read member" on public.comments;
create policy "sb comments read member" on public.comments for select to authenticated
  using (status = 'visible' and exists (select 1 from public.posts p where p.id = post_id and (select private.is_group_member(p.group_id))));
drop policy if exists "sb comments insert member" on public.comments;
create policy "sb comments insert member" on public.comments for insert to authenticated
  with check (author_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id and (select private.is_group_member(p.group_id))));

-- R1 fix: reactions are per-operation. Members may read counts, insert/delete
-- only their OWN reaction; nobody may update or delete another user's reaction.
drop policy if exists "sb reactions own toggle read member" on public.reactions;
create policy "sb reactions read member" on public.reactions for select to authenticated
  using ((select private.is_group_member((select group_id from public.posts where id = post_id))));
create policy "sb reactions insert own" on public.reactions for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_group_member((select group_id from public.posts where id = post_id))));
create policy "sb reactions delete own" on public.reactions for delete to authenticated
  using (user_id = (select auth.uid()) and (select private.is_group_member((select group_id from public.posts where id = post_id))));
-- (no UPDATE policy: reactions are immutable toggles, insert/delete only)

drop policy if exists "sb reports insert own read queue" on public.reports;
-- R1 fix: reporters can only create reports in the initial 'open' state;
-- 'actioned'/'dismissed' are moderator-only outcomes (reports update policy below).
create policy "sb reports insert own read queue" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');
create policy "sb reports read own or mods" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or public.is_admin_user() or (group_id is not null and (select private.is_group_mod(group_id))));
drop policy if exists "sb reports update mods" on public.reports;
create policy "sb reports update mods" on public.reports for update to authenticated
  using (public.is_admin_user() or (group_id is not null and (select private.is_group_mod(group_id))))
  with check (public.is_admin_user() or (group_id is not null and (select private.is_group_mod(group_id))));

drop policy if exists "sb moderation audit mods read" on public.moderation_actions;
create policy "sb moderation audit mods read" on public.moderation_actions for select to authenticated
  using (public.is_admin_user() or (group_id is not null and (select private.is_group_mod(group_id))));
drop policy if exists "sb moderation audit mods insert" on public.moderation_actions;
create policy "sb moderation audit mods insert" on public.moderation_actions for insert to authenticated
  with check (actor_id = (select auth.uid()) and (public.is_admin_user() or (group_id is not null and (select private.is_group_mod(group_id)))));
-- moderation_actions has no UPDATE/DELETE policies: append-only by design.

drop policy if exists "sb blocks own" on public.user_blocks;
create policy "sb blocks own" on public.user_blocks for all to authenticated
  using (blocker_id = (select auth.uid())) with check (blocker_id = (select auth.uid()));

-- NOTE: no direct-message table is created in this phase (explicitly prohibited).
-- Email addresses and school names are never exposed by these policies: group reads
-- return only group columns above; membership reads are own-row or moderator-scoped.
