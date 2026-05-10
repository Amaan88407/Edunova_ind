-- Enforce DB-level uniqueness on profile contact identifiers so duplicate
-- accounts cannot be created even if the application layer is bypassed.
--
-- Notes:
--   * `auth.users` already enforces uniqueness on email at the Supabase
--     authentication layer, but the public.profiles row is created
--     server-side after signup, so we add a defensive unique index here too.
--   * Phone is normalized to digits-only by the signup pipeline, so a plain
--     unique index is sufficient. NULL/empty values must be tolerated for
--     legacy rows that were created before the field was required, so we
--     filter them out using a partial unique index.

create unique index if not exists profiles_email_unique
  on public.profiles (lower(email))
  where email is not null and length(trim(email)) > 0;

create unique index if not exists profiles_phone_unique
  on public.profiles (phone)
  where phone is not null and length(trim(phone)) > 0;
