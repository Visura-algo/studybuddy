-- pgTAP tests for 20261217_daily_assignments.sql. Run: supabase test db (test project only).
-- NOT EXECUTED during development (no Supabase CLI/Docker/pgTAP available locally).
begin;
select plan(11);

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

-- R-final additions: direct duplicate insert, invalid ids, historical import, answer-without-assignment.
set local request.jwt.claim.sub = '11111111-1111-1111-1111-1111111111';
select throws_ok(
  $$insert into public.daily_question_assignments (user_id, question_id, subject, set_date) values ('11111111-1111-1111-1111-1111111111', 'q-1', 'Physics', '2026-12-16')$$,
  '23505', null, 'direct duplicate insert violates permanent uniqueness');
select throws_ok(
  $$select public.sb_assign_daily_question('2026-12-16', 'Physics', '')$$,
  '22023', null, 'empty question id rejected');
select results_eq(
  $$select public.sb_import_daily_assignments('[{"question_id":"q-1","subject":"Physics","date":"2026-12-14"},{"question_id":"q-hist","subject":"ICT","date":"2026-12-01","correct":true,"answered_at":"2026-12-01T10:00:00Z"}]'::jsonb)$$,
  array[1], 'historical import inserts only the new row');
select results_eq(
  $$select public.sb_import_daily_assignments('[{"question_id":"q-hist","subject":"ICT","date":"2026-12-01"}]'::jsonb)$$,
  array[0], 'historical re-import is idempotent');
select results_eq(
  $$select public.sb_record_daily_answer('q-never-assigned', true)$$,
  array[false], 'answer without assignment does not create a row');
set local request.jwt.claim.sub = '22222222-2222-2222-2222-2222222222';
select results_eq(
  $$select public.sb_assign_daily_question('2026-12-14', 'Physics', 'q-1')$$,
  array[true], 'uniqueness is per-user: second user may be assigned q-1');

select * from finish();
rollback;
