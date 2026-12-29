-- =========================================================================
-- BIKE MY TRIP Admin Dashboard — Recommended Supabase Tables & RLS Policies
-- Run ONLY the sections you still need in your Supabase SQL Editor.
-- For stricter security, replace `auth.role() = 'authenticated'` with an
-- allow-list check such as:
--   auth.jwt() ->> 'email' in ('admin@bikemytrip.in')
-- =========================================================================

-- 1. Optional tables if not yet created in your project:
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  link_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.past_rides (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date text not null,
  location text not null,
  details text not null default '',
  images jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;
alter table public.past_rides enable row level security;

-- Public read policies for bikemytrip.in
drop policy if exists "Public can read active announcements" on public.announcements;
create policy "Public can read active announcements"
  on public.announcements for select
  using (is_active = true);

drop policy if exists "Public can read past rides" on public.past_rides;
create policy "Public can read past rides"
  on public.past_rides for select
  using (true);

-- 2. Authenticated Admin Policies
drop policy if exists "Admins manage rides" on public.rides;
create policy "Admins manage rides"
  on public.rides for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admins manage ride_private_links" on public.ride_private_links;
create policy "Admins manage ride_private_links"
  on public.ride_private_links for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admins read ride_registrations" on public.ride_registrations;
create policy "Admins read ride_registrations"
  on public.ride_registrations for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admins read ride_waitlist" on public.ride_waitlist;
create policy "Admins read ride_waitlist"
  on public.ride_waitlist for select
  using (auth.role() = 'authenticated');

drop policy if exists "Admins manage announcements" on public.announcements;
create policy "Admins manage announcements"
  on public.announcements for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Admins manage past_rides" on public.past_rides;
create policy "Admins manage past_rides"
  on public.past_rides for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- 3. Storage bucket `Ridepics` policies
drop policy if exists "Public read Ridepics" on storage.objects;
create policy "Public read Ridepics"
  on storage.objects for select
  using (bucket_id = 'Ridepics');

drop policy if exists "Admins upload Ridepics" on storage.objects;
create policy "Admins upload Ridepics"
  on storage.objects for insert
  with check (bucket_id = 'Ridepics' and auth.role() = 'authenticated');

drop policy if exists "Admins update Ridepics" on storage.objects;
create policy "Admins update Ridepics"
  on storage.objects for update
  using (bucket_id = 'Ridepics' and auth.role() = 'authenticated');

drop policy if exists "Admins delete Ridepics" on storage.objects;
create policy "Admins delete Ridepics"
  on storage.objects for delete
  using (bucket_id = 'Ridepics' and auth.role() = 'authenticated');
