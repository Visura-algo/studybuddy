-- ArrowStudy Pro payments inbox — run ONCE in the Supabase SQL Editor.
-- Every "I've paid Rs 499" submission becomes a row here; the owner reviews
-- slips in Admin Dashboard -> Payments and Accept/Reject from there.
-- (Run backend/pro-mode.sql first if you have not already.)

create table if not exists public.pro_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  user_email text not null default '',
  user_name text not null default '',
  amount_lkr int not null default 299,
  plan text not null default 'monthly' check (plan in ('monthly','quarter','yearly','lifetime')),
  months int not null default 1,
  method text not null default 'manual-bank-transfer',
  reference text not null default '',
  note text not null default '',
  proof_url text not null default '',
  proof_name text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_at timestamptz,
  decided_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.pro_payments enable row level security;

-- Students: insert their own slip; read/update only their own rows.
create policy "pro_payments student insert own" on public.pro_payments
  for insert to authenticated with check (auth.uid() = user_id);
create policy "pro_payments student read own" on public.pro_payments
  for select to authenticated using (auth.uid() = user_id);
create policy "pro_payments student update own pending" on public.pro_payments
  for update to authenticated using (auth.uid() = user_id and status = 'pending')
  with check (auth.uid() = user_id and status = 'pending');

-- Admins (owner/admin roles): read and decide everything.
create policy "pro_payments admin read" on public.pro_payments
  for select to authenticated using (public.is_admin_user());
create policy "pro_payments admin update" on public.pro_payments
  for update to authenticated using (public.is_admin_user()) with check (public.is_admin_user());

-- If upgrading an existing table (created before plan columns), uncomment:
-- alter table public.pro_payments add column if not exists plan text not null default 'monthly';
-- alter table public.pro_payments add column if not exists months int not null default 1;

-- Server-side entitlement: Pro is active when an approved slip covers now.
-- (Client also reads synced state for offline/demo; this RPC is the authority.)
create or replace function public.pro_status_for(uid uuid)
returns text language sql security definer set search_path = public stable as $$
  select case
    when exists (
      select 1 from public.pro_payments
      where user_id = uid and status = 'approved'
        and coalesce(decided_at, created_at) + (months || ' months')::interval > now()
    ) then 'active'
    when exists (select 1 from public.pro_payments where user_id = uid and status = 'pending') then 'pending'
    else 'free'
  end;
$$;
grant execute on function public.pro_status_for(uuid) to authenticated;
