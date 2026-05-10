-- PROFILE_VIEWS: tracks genuine public tutor profile page views.
-- Rules:
--   * Counts a view only for visitors who are not the tutor themselves.
--   * Deduplicates repeated views within a short time window (server-side via insert RPC).
--   * Each row represents one accepted view.

create table if not exists public.profile_views (
  id uuid default gen_random_uuid() primary key,
  tutor_id uuid references public.tutors(id) on delete cascade not null,
  viewer_id uuid references auth.users(id) on delete set null,
  visitor_key text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists profile_views_tutor_id_idx on public.profile_views(tutor_id);
create index if not exists profile_views_tutor_recent_idx on public.profile_views(tutor_id, created_at desc);

alter table public.profile_views enable row level security;

-- Anyone may read aggregated/own views; tutors can list views for their own profile.
drop policy if exists "Tutor can read own profile views" on public.profile_views;
create policy "Tutor can read own profile views" on public.profile_views
  for select using (
    auth.uid() in (select user_id from public.tutors where id = tutor_id)
  );

-- Inserts go only through the RPC below (security definer), so block direct inserts.
drop policy if exists "No direct inserts" on public.profile_views;
create policy "No direct inserts" on public.profile_views
  for insert with check (false);

-- RPC: record_profile_view
--   Inserts a row only if:
--     * the tutor exists
--     * the caller (or anonymous visitor) is NOT the tutor's own user_id
--     * no view from the same viewer/visitor_key exists in the last 30 minutes for this tutor
create or replace function public.record_profile_view(
  p_tutor_id uuid,
  p_visitor_key text default null
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_caller uuid := auth.uid();
  v_exists boolean;
begin
  select user_id into v_owner from public.tutors where id = p_tutor_id;
  if v_owner is null then
    return false;
  end if;

  -- Don't count the tutor viewing themselves.
  if v_caller is not null and v_caller = v_owner then
    return false;
  end if;

  -- Dedupe within 30 minutes per (tutor, viewer_id) OR (tutor, visitor_key).
  select exists(
    select 1 from public.profile_views
    where tutor_id = p_tutor_id
      and created_at > now() - interval '30 minutes'
      and (
        (v_caller is not null and viewer_id = v_caller)
        or (v_caller is null and p_visitor_key is not null and visitor_key = p_visitor_key)
      )
  ) into v_exists;

  if v_exists then
    return false;
  end if;

  insert into public.profile_views (tutor_id, viewer_id, visitor_key)
  values (p_tutor_id, v_caller, p_visitor_key);

  return true;
end;
$$;

grant execute on function public.record_profile_view(uuid, text) to anon, authenticated;
