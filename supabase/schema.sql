-- Tubig Catbalogan Tracker — Minimal Free-Tier Supabase Schema (Realtime Enabled)
-- Run once inside the Supabase SQL Editor to enable multi-device live sync.
-- Then copy VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY into `.env` (or Netlify env vars).

create table if not exists public.water_app_state (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

-- Required so Supabase Realtime broadcasts full row payloads on UPDATE/DELETE
alter table public.water_app_state replica identity full;

alter table public.water_app_state enable row level security;

-- Pilot demo policies (replace with role-based auth before citywide production rollout)
drop policy if exists "Public read water_app_state" on public.water_app_state;
create policy "Public read water_app_state"
  on public.water_app_state
  for select
  using (true);

drop policy if exists "Public upsert water_app_state" on public.water_app_state;
create policy "Public upsert water_app_state"
  on public.water_app_state
  for insert
  with check (true);

drop policy if exists "Public update water_app_state" on public.water_app_state;
create policy "Public update water_app_state"
  on public.water_app_state
  for update
  using (true);

-- Idempotently enable Supabase Realtime replication on `public.water_app_state`
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'water_app_state'
  ) then
    alter publication supabase_realtime add table public.water_app_state;
  end if;
end $$;

-- Server-side PIN verification RPC for Dispatcher and Barangay Official actions.
-- For production rollout, move PIN hashes into a private table gated by Supabase Auth / Vault.
create or replace function public.verify_official_pin(
  p_role text,
  p_barangay text default '',
  p_pin text default ''
)
returns boolean
language plpgsql
immutable
security invoker
set search_path = public
as $$
declare
  v_role text := lower(trim(coalesce(p_role, '')));
  v_brgy text := lower(trim(coalesce(p_barangay, '')));
  v_pin text := trim(coalesce(p_pin, ''));
begin
  if v_pin = '' then
    return false;
  end if;

  if v_role = 'dispatcher' then
    return v_pin = '8888';
  end if;

  if v_role = 'barangay' then
    if v_pin = '0000' then
      return true;
    end if;

    return case v_brgy
      when 'brgy. mercedes' then v_pin = '1234'
      when 'brgy. bunuanan' then v_pin = '5678'
      when 'brgy. guinsorngan' then v_pin = '2345'
      when 'brgy. casantolan' then v_pin = '3456'
      when 'brgy. 13' then v_pin = '1313'
      else false
    end;
  end if;

  return false;
end;
$$;

grant execute on function public.verify_official_pin(text, text, text) to anon, authenticated;
