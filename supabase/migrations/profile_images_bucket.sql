-- Profile images storage bucket
-- Run this in the Supabase SQL editor (or via the CLI) once.
--
-- Creates a public `profile-images` bucket and RLS policies that let an
-- authenticated user upload / replace / delete objects ONLY inside their
-- own folder (named after their auth UID). Reads are public so we can use
-- a stable public URL on the website.

insert into storage.buckets (id, name, public)
values ('profile-images', 'profile-images', true)
on conflict (id) do update set public = excluded.public;

-- Public read for displaying images on tutor cards, profiles, navbar, etc.
drop policy if exists "profile-images public read" on storage.objects;
create policy "profile-images public read"
  on storage.objects
  for select
  using (bucket_id = 'profile-images');

-- Only the authenticated owner can upload into their own folder.
drop policy if exists "profile-images owner insert" on storage.objects;
create policy "profile-images owner insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owner may overwrite their existing object.
drop policy if exists "profile-images owner update" on storage.objects;
create policy "profile-images owner update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owner may delete their own object.
drop policy if exists "profile-images owner delete" on storage.objects;
create policy "profile-images owner delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
