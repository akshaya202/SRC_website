create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  phone text not null check (char_length(phone) between 1 and 30),
  email text not null check (char_length(email) between 1 and 254),
  service text not null check (service in (
    'Residential Construction',
    'Commercial Construction',
    'Interior Designing',
    'Modular Kitchen',
    'Bedroom & Living Room Interiors',
    'Home Renovation',
    'Office Interiors',
    'Architectural Design',
    'Other'
  )),
  location text not null check (char_length(location) between 1 and 150),
  message text not null check (char_length(message) between 1 and 3000),
  status text not null default 'Pending' check (status in ('Pending', 'Contacted', 'Completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  category text not null check (category in ('Residential', 'Commercial', 'Interiors', 'Renovation')),
  location text not null check (char_length(location) between 1 and 150),
  year text not null check (char_length(year) between 1 and 4),
  description text not null check (char_length(description) between 1 and 1000),
  image text not null check (image ~* '^https://[^[:space:]]+$' and char_length(image) <= 2000),
  image_path text,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  filename text not null unique,
  url text not null,
  type text not null check (type in ('image', 'video')),
  description text check (description is null or char_length(description) between 1 and 1000),
  category text check (category is null or category in ('Residential', 'Commercial', 'Interiors', 'Renovation')),
  location text,
  year text,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select conname
    from pg_constraint
    where conrelid = 'public.enquiries'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.enquiries drop constraint %I', constraint_name);
  end loop;
end;
$$;
update public.enquiries set status = 'Pending' where status = 'New';
alter table public.enquiries alter column status set default 'Pending';
alter table public.enquiries
  add constraint enquiries_status_check check (status in ('Pending', 'Contacted', 'Completed'));
alter table public.projects add column if not exists image_path text;
alter table public.gallery add column if not exists description text;
alter table public.gallery add column if not exists category text;
alter table public.gallery add column if not exists location text;
alter table public.gallery add column if not exists year text;
alter table public.gallery add column if not exists featured boolean not null default false;
alter table public.gallery add column if not exists filename text;
alter table public.gallery add column if not exists url text;
alter table public.gallery add column if not exists type text;
alter table public.gallery add column if not exists updated_at timestamptz not null default now();
alter table public.gallery drop constraint if exists gallery_category_check;
alter table public.gallery
  add constraint gallery_category_check
  check (category is null or category in ('Residential', 'Commercial', 'Interiors', 'Renovation'));
alter table public.gallery drop constraint if exists gallery_description_check;
alter table public.gallery
  add constraint gallery_description_check
  check (description is null or char_length(description) between 1 and 1000);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gallery',
  'gallery',
  true,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists enquiries_set_updated_at on public.enquiries;
create trigger enquiries_set_updated_at
before update on public.enquiries
for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists gallery_set_updated_at on public.gallery;
create trigger gallery_set_updated_at
before update on public.gallery
for each row execute function public.set_updated_at();

alter table public.enquiries enable row level security;
alter table public.projects enable row level security;
alter table public.gallery enable row level security;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('enquiries', 'projects', 'gallery')
  loop
    execute format('drop policy %I on %I.%I', existing_policy.policyname, existing_policy.schemaname, existing_policy.tablename);
  end loop;
end;
$$;

grant usage on schema public to anon, authenticated;
revoke all on public.enquiries, public.projects, public.gallery from public, anon, authenticated;
grant select on public.projects, public.gallery to anon, authenticated;
grant insert (name, phone, email, service, location, message) on public.enquiries to anon, authenticated;
grant select, update, delete on public.enquiries to authenticated;
grant insert, update, delete on public.projects, public.gallery to authenticated;

drop policy if exists projects_public_read on public.projects;
create policy projects_public_read
on public.projects for select
to anon, authenticated
using (true);

drop policy if exists gallery_public_read on public.gallery;
create policy gallery_public_read
on public.gallery for select
to anon, authenticated
using (true);

drop policy if exists enquiries_public_insert on public.enquiries;
create policy enquiries_public_insert
on public.enquiries for insert
to anon, authenticated
with check (status = 'Pending');

drop policy if exists enquiries_admin_read on public.enquiries;
create policy enquiries_admin_read
on public.enquiries for select
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists enquiries_admin_update on public.enquiries;
create policy enquiries_admin_update
on public.enquiries for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists enquiries_admin_delete on public.enquiries;
create policy enquiries_admin_delete
on public.enquiries for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists projects_admin_insert on public.projects;
create policy projects_admin_insert
on public.projects for insert
to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists projects_admin_update on public.projects;
create policy projects_admin_update
on public.projects for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists projects_admin_delete on public.projects;
create policy projects_admin_delete
on public.projects for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists gallery_admin_insert on public.gallery;
create policy gallery_admin_insert
on public.gallery for insert
to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists gallery_admin_update on public.gallery;
create policy gallery_admin_update
on public.gallery for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists gallery_admin_delete on public.gallery;
create policy gallery_admin_delete
on public.gallery for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname like 'gallery_bucket_%'
  loop
    execute format('drop policy %I on %I.%I', existing_policy.policyname, existing_policy.schemaname, existing_policy.tablename);
  end loop;
end;
$$;

grant select on storage.objects to anon, authenticated;
grant insert, update, delete on storage.objects to authenticated;

drop policy if exists gallery_bucket_public_read on storage.objects;
create policy gallery_bucket_public_read
on storage.objects for select
to anon, authenticated
using (bucket_id = 'gallery');

drop policy if exists gallery_bucket_admin_insert on storage.objects;
create policy gallery_bucket_admin_insert
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'gallery'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

drop policy if exists gallery_bucket_admin_update on storage.objects;
create policy gallery_bucket_admin_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'gallery'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
)
with check (
  bucket_id = 'gallery'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

drop policy if exists gallery_bucket_admin_delete on storage.objects;
create policy gallery_bucket_admin_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'gallery'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

drop policy if exists gallery_bucket_insert_guard on storage.objects;
create policy gallery_bucket_insert_guard
on storage.objects as restrictive
for insert
to anon, authenticated
with check (
  bucket_id <> 'gallery'
  or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

drop policy if exists gallery_bucket_update_guard on storage.objects;
create policy gallery_bucket_update_guard
on storage.objects as restrictive
for update
to anon, authenticated
using (
  bucket_id <> 'gallery'
  or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
)
with check (
  bucket_id <> 'gallery'
  or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

drop policy if exists gallery_bucket_delete_guard on storage.objects;
create policy gallery_bucket_delete_guard
on storage.objects as restrictive
for delete
to anon, authenticated
using (
  bucket_id <> 'gallery'
  or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);
