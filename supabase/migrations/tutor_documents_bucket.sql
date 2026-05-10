-- ============================================================================
-- tutor-documents bucket — Storage RLS policies (UI-compatible)
--
-- The `tutor-documents` Storage bucket already exists. This file contains ONLY
-- the four policy statements that the Supabase Dashboard's Storage > Policies
-- UI generates when you click "New policy" → "For full customization". You
-- can either:
--
--   (a) Paste this entire file into the SQL Editor and run it, OR
--   (b) Recreate each policy from the Storage > Policies UI using the same
--       `Allowed operation`, `Target roles`, `USING` and `WITH CHECK`
--       expressions shown below.
--
-- This file does NOT:
--   * ALTER TABLE storage.objects
--   * change ownership of storage.objects
--   * touch storage.buckets / storage schema
--
-- The four policies cover the Read / Insert / Update / Delete operations the
-- verification flow needs, and they all scope writes to the authenticated
-- user's own folder so RLS is satisfied by paths like
--   `<auth.uid()>/<timestamp>_<field>_<filename>`
-- which is exactly what the upload code in
--   app/verify-account/page.tsx
--   app/teacher/get-verified/page.tsx
--   app/tutor-dashboard/page.tsx
--   components/dashboard/verification-section.tsx
-- already produces via `supabase.storage.from('tutor-documents').upload(...)`.
-- ============================================================================

-- Idempotent: drop any prior version of these named policies so re-running
-- this script never errors. (DROP POLICY is also what the Storage UI runs
-- when you delete a policy from the dashboard.)
drop policy if exists "tutor-documents public read"  on storage.objects;
drop policy if exists "tutor-documents owner insert" on storage.objects;
drop policy if exists "tutor-documents owner update" on storage.objects;
drop policy if exists "tutor-documents owner delete" on storage.objects;

-- 1. Public read — required so getPublicUrl() links work in the admin /
--    profile / dashboard UIs.
--    Storage UI equivalent:
--      Allowed operation: SELECT
--      Target roles:      (default — public)
--      USING:             bucket_id = 'tutor-documents'
create policy "tutor-documents public read"
on storage.objects for select
using (bucket_id = 'tutor-documents');

-- 2. Authenticated insert — only into the caller's own folder.
--    Storage UI equivalent:
--      Allowed operation: INSERT
--      Target roles:      authenticated
--      WITH CHECK:        bucket_id = 'tutor-documents'
--                         and (storage.foldername(name))[1] = auth.uid()::text
create policy "tutor-documents owner insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'tutor-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- 3. Authenticated update — only their own files.
--    Storage UI equivalent:
--      Allowed operation: UPDATE
--      Target roles:      authenticated
--      USING / WITH CHECK: same expression as INSERT
create policy "tutor-documents owner update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'tutor-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'tutor-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- 4. Authenticated delete — only their own files.
--    Storage UI equivalent:
--      Allowed operation: DELETE
--      Target roles:      authenticated
--      USING:             bucket_id = 'tutor-documents'
--                         and (storage.foldername(name))[1] = auth.uid()::text
create policy "tutor-documents owner delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'tutor-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);
