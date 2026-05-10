-- Migration to add new fields to the tutors table for the two-sided marketplace upgrade.

ALTER TABLE public.tutors
ADD COLUMN IF NOT EXISTS teaching_mode text DEFAULT 'online' CHECK (teaching_mode IN ('online', 'offline', 'both')),
ADD COLUMN IF NOT EXISTS languages text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS education text,
ADD COLUMN IF NOT EXISTS certifications text,
ADD COLUMN IF NOT EXISTS total_students integer DEFAULT 0;

ALTER TABLE public.tutors
ALTER COLUMN verification_status DROP DEFAULT;

CREATE UNIQUE INDEX IF NOT EXISTS tutors_user_id_key ON public.tutors(user_id);
