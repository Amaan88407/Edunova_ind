-- Add subscription plan fields to the tutors table

ALTER TABLE public.tutors
ADD COLUMN IF NOT EXISTS plan_type text DEFAULT 'free',
ADD COLUMN IF NOT EXISTS plan_status text DEFAULT 'active',
ADD COLUMN IF NOT EXISTS plan_start_date timestamp with time zone,
ADD COLUMN IF NOT EXISTS plan_expiry timestamp with time zone;
