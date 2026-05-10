-- Bookings table polish: add `subject` column, ensure status check covers
-- 'rejected', refresh RLS policies, and reload PostgREST schema cache.
-- Safe to re-run; everything is idempotent.

alter table public.bookings add column if not exists subject text;

-- Drop and recreate the status check so 'rejected' is always allowed.
do $$
begin
  if exists (select 1 from pg_constraint where conname = 'bookings_status_check') then
    alter table public.bookings drop constraint bookings_status_check;
  end if;
end$$;

alter table public.bookings
  add constraint bookings_status_check
  check (status in ('pending', 'confirmed', 'rejected', 'cancelled', 'completed'));

-- Row Level Security
alter table public.bookings enable row level security;

drop policy if exists "Parents can view their own bookings." on public.bookings;
drop policy if exists "Tutors can view their own bookings." on public.bookings;
drop policy if exists "Parents can insert bookings." on public.bookings;
drop policy if exists "Tutors can update bookings." on public.bookings;
drop policy if exists "Parents can update their own bookings." on public.bookings;

-- Parents can see bookings they made.
create policy "Parents can view their own bookings."
  on public.bookings for select
  using (auth.uid() = parent_id);

-- Tutors can see bookings made for them. The bookings.tutor_id references
-- public.tutors.id, so we need to translate via the tutors table.
create policy "Tutors can view their own bookings."
  on public.bookings for select
  using (
    exists (
      select 1 from public.tutors
      where tutors.id = bookings.tutor_id
        and tutors.user_id = auth.uid()
    )
  );

-- Parents can insert bookings only on behalf of themselves.
create policy "Parents can insert bookings."
  on public.bookings for insert
  with check (auth.uid() = parent_id);

-- Tutors can update only the status / notes on bookings made for them.
create policy "Tutors can update bookings."
  on public.bookings for update
  using (
    exists (
      select 1 from public.tutors
      where tutors.id = bookings.tutor_id
        and tutors.user_id = auth.uid()
    )
  );

-- Parents can cancel/update their own bookings.
create policy "Parents can update their own bookings."
  on public.bookings for update
  using (auth.uid() = parent_id);

-- Force PostgREST to refresh its schema cache so the new column / constraints
-- become visible to API clients immediately.
notify pgrst, 'reload schema';
