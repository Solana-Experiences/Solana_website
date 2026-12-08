-- =====================================================================
--  SOLANA website — database setup for Supabase
--  Safe to run more than once. Run it in your Supabase project: SQL Editor → New query → paste → Run.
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

drop policy if exists "admins can see admins" on public.admins;
create policy "admins can see admins" on public.admins for select using (public.is_admin());

-- 3. Public can read published content; only admins can change it
drop policy if exists "read published pages" on public.pages;
create policy "read published pages"    on public.pages    for select using (coalesce(data->>'published','true') <> 'false' or public.is_admin());
drop policy if exists "read published products" on public.products;
create policy "read published products" on public.products for select using (coalesce(data->>'published','true') <> 'false' or public.is_admin());
drop policy if exists "read published events" on public.events;
create policy "read published events"   on public.events   for select using (coalesce(data->>'published','true') <> 'false' or public.is_admin());
drop policy if exists "read active popups" on public.popups;
create policy "read active popups"      on public.popups   for select using (coalesce(data->>'enabled','false') = 'true' or public.is_admin());
drop policy if exists "read carousels" on public.carousels;
create policy "read carousels"          on public.carousels for select using (true);
drop policy if exists "read media" on public.media;
create policy "read media"              on public.media    for select using (true);
drop policy if exists "read settings" on public.settings;
create policy "read settings"           on public.settings for select using (true);

do $$
declare t text;
begin
  foreach t in array array['pages','products','events','carousels','popups','media','settings'] loop
    execute format('drop policy if exists %I on public.%I', 'admin insert ' || t, t);
    execute format('drop policy if exists %I on public.%I', 'admin update ' || t, t);
    execute format('drop policy if exists %I on public.%I', 'admin delete ' || t, t);
    execute format('create policy %I on public.%I for insert with check (public.is_admin())', 'admin insert ' || t, t);
    execute format('create policy %I on public.%I for update using (public.is_admin()) with check (public.is_admin())', 'admin update ' || t, t);
    execute format('create policy %I on public.%I for delete using (public.is_admin())', 'admin delete ' || t, t);
  end loop;
end $$;

-- 4. Messages: anyone can send (contact form / popup sign-ups); only admins can read
drop policy if exists "anyone can send a message" on public.messages;
create policy "anyone can send a message" on public.messages for insert
  with check (length(data::text) < 10000 and coalesce(data->>'read','false') = 'false');
drop policy if exists "admin read messages" on public.messages;
create policy "admin read messages"   on public.messages for select using (public.is_admin());
drop policy if exists "admin update messages" on public.messages;
create policy "admin update messages" on public.messages for update using (public.is_admin());
drop policy if exists "admin delete messages" on public.messages;
create policy "admin delete messages" on public.messages for delete using (public.is_admin());

-- 5. Image storage (public bucket; only admins upload/delete)
insert into storage.buckets (id, name, public) values ('media', 'media', true)
  on conflict (id) do update set public = true;

drop policy if exists "public read media files" on storage.objects;
create policy "public read media files"  on storage.objects for select using (bucket_id = 'media');
drop policy if exists "admin upload media files" on storage.objects;
create policy "admin upload media files" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "admin update media files" on storage.objects;
create policy "admin update media files" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
drop policy if exists "admin delete media files" on storage.objects;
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

-- 7. Table access for the website (newer Supabase projects don't grant this automatically)
grant usage on schema public to anon, authenticated;
grant select on public.pages, public.products, public.events, public.carousels, public.popups, public.media, public.settings to anon, authenticated;
grant insert, update, delete on public.pages, public.products, public.events, public.carousels, public.popups, public.media, public.settings to authenticated;
grant insert on public.messages to anon, authenticated;
grant select, update, delete on public.messages to authenticated;
grant select on public.admins to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
