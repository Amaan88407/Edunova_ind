-- Adds the columns the "Complete Tutor Profile" form actually writes
-- (previously missing — UPDATE was failing silently and `avatar`
-- therefore never persisted to the tutors row), plus a `showcase_images`
-- array to power the public skill-showcase gallery on tutor profiles.
--
-- Safe to run multiple times. Reuses the public `profile-images`
-- bucket created in profile_images_bucket.sql; showcase objects are
-- stored under `<auth.uid()>/showcase/...` so the existing RLS policy
-- (which keys off the first folder segment) already allows uploads.

ALTER TABLE public.tutors
  ADD COLUMN IF NOT EXISTS monthly_rate numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS days_available text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS time_slots text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS demo_class boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS languages_spoken text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS classes_taught text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS showcase_images text[] DEFAULT '{}';

-- Backfill `tutors.avatar` from `profiles.avatar` for any rows where
-- the tutor row never received its avatar because of the silent update
-- failure described above.
UPDATE public.tutors t
SET avatar = p.avatar
FROM public.profiles p
WHERE t.user_id = p.id
  AND (t.avatar IS NULL OR t.avatar = '')
  AND p.avatar IS NOT NULL
  AND p.avatar <> '';
