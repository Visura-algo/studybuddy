-- pgTAP RLS tests for the Community/Paper Hub migration (20261216).
-- Run (requires a local/test Supabase DB with migrations applied):
--   supabase test db
-- NOT executed during R1 development (no Supabase CLI/Docker/pgTAP available locally) —
-- must be run against a test project before any production application.
begin;
select plan(23);

-- Fixture users
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-1111111111', 'owner@example.com'),
  ('22222222-2222-2222-2222-2222222222', 'member@example.com'),
  ('33333333-3333-3333-3333-3333333333', 'outsider@example.com');

-- Public group owned by owner; private group owned by owner.
insert into public.groups (id, name, visibility, owner_id) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Public Study', 'public', '11111111-1111-1111-1111-1111111111'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Private Class', 'private', '11111111-1111-1111-1111-1111111111');
-- Owner memberships are created by trg_create_owner_membership; member joins public group.
insert into public.group_memberships (group_id, user_id, role, status)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-2222222222', 'member', 'member');
insert into public.posts (id, group_id, author_id, body) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-1111111111', 'hello public'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-1111111111', 'secret private');

-- 1. Group creation trigger created the owner's membership row.
select results_eq(
  $$select role from public.group_memberships where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and user_id = '11111111-1111-1111-1111-1111111111'$$,
  array['owner'], 'owner membership auto-created on group insert');

-- anon: hold no grants on community tables.
set local role anon;
select throws_ok($$select * from public.posts$$, '42501', null, 'anon cannot read posts');
select throws_ok($$insert into public.posts (group_id, author_id, body) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-2222222222', 'x')$$, '42501', null, 'anon cannot insert posts');

-- outsider (authenticated, non-member): private content invisible.
set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-3333333333';
select is_empty($$select * from public.posts where group_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$, 'outsider reads no private posts');
select throws_ok($$insert into public.posts (group_id, author_id, body) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-3333333333', 'intrude')$$, '42501', null, 'outsider cannot post to private group');
select throws_ok($$insert into public.group_memberships (group_id, user_id, role, status) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-3333333333', 'owner', 'member')$$, '42501', null, 'self-promotion to owner rejected');
select throws_ok($$insert into public.group_memberships (group_id, user_id, role, status) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-3333333333', 'mod', 'member')$$, '42501', null, 'self-promotion to mod rejected');
select results_eq($$insert into public.group_memberships (group_id, user_id, role, status) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-3333333333', 'member', 'requested') returning status$$, array['requested'], 'join request to private group allowed');
select throws_ok($$update public.group_memberships set role = 'mod' where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and user_id = '33333333-3333-3333-3333-3333333333'$$, '42501', null, 'outsider cannot update any membership role');

-- member: can read public posts, cannot read private, can like own reaction only.
set local request.jwt.claim.sub = '22222222-2222-2222-2222-2222222222';
select results_eq($$select body from public.posts where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'$$, array['hello public'], 'member reads public post');
select is_empty($$select * from public.posts where group_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$, 'member of public group reads no private posts');
select results_eq($$insert into public.reactions (post_id, user_id) values ('cccccccc-cccc-cccc-cccc-cccccccccccc', '22222222-2222-2222-2222-2222222222') returning kind$$, array['like'], 'member likes a post');
select throws_ok($$insert into public.reactions (post_id, user_id) values ('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-1111111111')$$, '42501', null, 'cannot forge another user reaction');
select throws_ok($$delete from public.reactions where post_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and user_id = '11111111-1111-1111-1111-1111111111'$$, '42501', null, 'cannot delete another user reaction');
select throws_ok($$update public.group_memberships set role = 'mod' where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and user_id = '22222222-2222-2222-2222-2222222222'$$, '42501', null, 'member cannot promote self via update');
select results_eq($$insert into public.reports (reporter_id, group_id, target_type, target_id, reason, status) values ('22222222-2222-2222-2222-2222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'post', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'spam', 'open') returning status$$, array['open'], 'member files an open report');
select throws_ok($$insert into public.reports (reporter_id, group_id, target_type, target_id, reason, status) values ('22222222-2222-2222-2222-2222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'post', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'spam', 'actioned')$$, '42501', null, 'reporter cannot pre-action a report');
select throws_ok($$update public.reports set status = 'dismissed' where reporter_id = '22222222-2222-2222-2222-2222222222'$$, '42501', null, 'reporter cannot update report status');
select throws_ok($$select * from public.moderation_actions$$, '42501', null, 'ordinary member cannot read moderation log');

-- owner/mod: approve request, remove post, audit write.
set local request.jwt.claim.sub = '11111111-1111-1111-1111-1111111111';
select results_eq($$update public.group_memberships set status = 'member' where group_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' and user_id = '33333333-3333-3333-3333-3333333333' returning status$$, array['member'], 'owner approves join request');
select results_eq($$update public.posts set status = 'removed' where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' returning status$$, array['removed'], 'owner moderates (removes) a post');

-- author cannot resurrect a removed post.
set local request.jwt.claim.sub = '22222222-2222-2222-2222-2222222222';
select throws_ok($$insert into public.posts (group_id, author_id, body) values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-2222222222', 'still outsider')$$, '42501', null, 'non-member of private group still cannot post');

-- papers: anon reads verified only.
set local role anon;
select is_empty($$select * from public.papers where status <> 'verified'$$, 'anon sees no unverified papers');

select * from finish();
rollback;
