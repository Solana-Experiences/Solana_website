-- =====================================================================
--  SOLANA website — database setup for Supabase
--  Run this once in your Supabase project: SQL Editor → New query → paste → Run.
-- =====================================================================

-- 1. Content tables (each row stores its content as flexible JSON)
do $$
declare t text;
begin
  foreach t in array array['pages','products','events','carousels','popups','media','messages'] loop
    execute format($f$
      create table if not exists public.%I (
        id          text primary key,
        data        jsonb not null default '{}'::jsonb,
        created_at  timestamptz not null default now(),
        updated_at  timestamptz not null default now()
      )$f$, t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create table if not exists public.settings (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;

-- 2. Who is allowed into /admin
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email   text
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create policy "admins can see admins" on public.admins for select using (public.is_admin());

-- 3. Public can read published content; only admins can change it
create policy "read published pages"    on public.pages    for select using (coalesce(data->>'published','true') <> 'false' or public.is_admin());
create policy "read published products" on public.products for select using (coalesce(data->>'published','true') <> 'false' or public.is_admin());
create policy "read published events"   on public.events   for select using (coalesce(data->>'published','true') <> 'false' or public.is_admin());
create policy "read active popups"      on public.popups   for select using (coalesce(data->>'enabled','false') = 'true' or public.is_admin());
create policy "read carousels"          on public.carousels for select using (true);
create policy "read media"              on public.media    for select using (true);
create policy "read settings"           on public.settings for select using (true);

do $$
declare t text;
begin
  foreach t in array array['pages','products','events','carousels','popups','media','settings'] loop
    execute format('create policy "admin insert %1$s" on public.%1$I for insert with check (public.is_admin())', t);
    execute format('create policy "admin update %1$s" on public.%1$I for update using (public.is_admin()) with check (public.is_admin())', t);
    execute format('create policy "admin delete %1$s" on public.%1$I for delete using (public.is_admin())', t);
  end loop;
end $$;

-- 4. Messages: anyone can send (contact form / popup sign-ups); only admins can read
create policy "anyone can send a message" on public.messages for insert
  with check (length(data::text) < 10000 and coalesce(data->>'read','false') = 'false');
create policy "admin read messages"   on public.messages for select using (public.is_admin());
create policy "admin update messages" on public.messages for update using (public.is_admin());
create policy "admin delete messages" on public.messages for delete using (public.is_admin());

-- 5. Image storage (public bucket; only admins upload/delete)
insert into storage.buckets (id, name, public) values ('media', 'media', true)
  on conflict (id) do update set public = true;

create policy "public read media files"  on storage.objects for select using (bucket_id = 'media');
create policy "admin upload media files" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
create policy "admin update media files" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
create policy "admin delete media files" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());

-- =====================================================================
--  6. Make yourself an admin
--  a) Supabase → Authentication → Users → "Add user" (email + password).
--  b) Run the line below with that email (repeat for each owner):
--
--  insert into public.admins (user_id, email)
--    select id, email from auth.users where email = 'owner@example.com';
--
--  c) Recommended: Authentication → Sign In / Providers → turn OFF "Allow new users to sign up".
-- =====================================================================
