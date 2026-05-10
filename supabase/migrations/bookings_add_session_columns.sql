-- Adds the columns the booking form writes to. Idempotent.
alter table public.bookings add column if not exists student_name text;
alter table public.bookings add column if not exists parent_contact text;
alter table public.bookings add column if not exists notes text;
alter table public.bookings add column if not exists session_mode text not null default 'online';
alter table public.bookings add column if not exists meeting_link text;
alter table public.bookings add column if not exists location text;

-- Allow only valid session_mode values (skip if a constraint with that name already exists).
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'bookings_session_mode_check'
  ) then
    alter table public.bookings
      add constraint bookings_session_mode_check
      check (session_mode in ('online', 'offline', 'both'));
  end if;
end$$;

-- Force PostgREST to refresh its schema cache so the new columns become visible immediately.
notify pgrst, 'reload schema';
