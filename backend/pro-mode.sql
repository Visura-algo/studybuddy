-- ArrowStudy Pro (Rs 499, manual bank transfer) â€” run ONCE in Supabase SQL Editor.
-- 1) Receipts bucket (private): students upload payment proof; only admins can list/read it.
insert into storage.buckets (id, name, public)
values ('pro-receipts', 'pro-receipts', false)
on conflict (id) do nothing;

-- Owner can read/write everything in the bucket; students can only upload to their own prefix.
create policy "pro-receipts owner read" on storage.objects
  for select to authenticated using (bucket_id = 'pro-receipts' and public.is_admin_user());
create policy "pro-receipts student upload own" on storage.objects
  for insert to authenticated with check (bucket_id = 'pro-receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "pro-receipts owner write" on storage.objects
  for all to authenticated using (bucket_id = 'pro-receipts' and public.is_admin_user()) with check (bucket_id = 'pro-receipts' and public.is_admin_user());

-- 2) Let admins update a student's synced state (Pro approve/reject writes pro.status there).
--    study_state already has RLS: owners write their own rows. Admins need a policy too.
create policy "study_state admin write" on public.study_state
  for all to authenticated using (public.is_admin_user()) with check (public.is_admin_user());
create policy "study_state admin read" on public.study_state
  for select to authenticated using (public.is_admin_user());

