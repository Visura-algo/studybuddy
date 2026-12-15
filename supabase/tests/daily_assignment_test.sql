-- pgTAP tests for 20261217_daily_assignments.sql. Run: supabase test db (test project only).
-- NOT EXECUTED during development (no Supabase CLI/Docker/pgTAP available locally).
begin;
select plan(5);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-1111111111', 'a@example.com'),
  ('22222222-2222-2222-2222-2222222222', 'b@example.com');

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-1111111111';

select results_eq(
  $$select public.sb_assign_daily_question('2026-12-14', 'Physics', 'q-1')$$,
  array[true], 'first assignment of q-1 succeeds');
select results_eq(
  $$select public.sb_assign_daily_question('2026-12-15', 'Physics', 'q-1')$$,
  array[false], 'same question next day: already assigned (no repeat)');
select results_eq(
  $$select public.sb_record_daily_answer('q-1', true)$$,
  array[true], 'answer recorded on own assignment');
select results_eq(
  $$select correct from public.daily_question_assignments where question_id = 'q-1'$$,
  array[true], 'answer persisted');

set local request.jwt.claim.sub = '22222222-2222-2222-2222-2222222222';
select is_empty(
  $$select * from public.daily_question_assignments where question_id = 'q-1'$$,
  'other user sees none of user A assignments');

select * from finish();
rollback;
