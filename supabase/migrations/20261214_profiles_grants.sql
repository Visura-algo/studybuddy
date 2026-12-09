-- StudyBuddy additive migration: fix profile-sync 403s.
-- Root cause (verified live): the own-row RLS policy on public.profiles is correct
-- (auth.uid() = id for USING and WITH CHECK), but the `authenticated` role was
-- missing the table-level INSERT privilege, so PostgREST upserts
-- (INSERT ... ON CONFLICT DO UPDATE) failed with 42501 permission denied while
-- SELECT/PATCH worked. Grant the missing privileges; RLS still restricts every
-- row to its owner, and DELETE remains ungranted.

grant select, insert, update on public.profiles to authenticated;

drop policy if exists "sb own profile" on public.profiles;
create policy "sb own profile" on public.profiles for all to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);
