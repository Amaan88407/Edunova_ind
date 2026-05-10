-- 1. DROP EXISTING SCHEMA TO RESOLVE ANY PREVIOUS TYPE CONFLICTS
drop table if exists public.messages cascade;
drop table if exists public.reviews cascade;
drop table if exists public.bookings cascade;
drop table if exists public.tutors cascade;
drop table if exists public.profiles cascade;

-- 2. SCHEMA DEFINITION

-- PROFILES TABLE
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text,
  name text,
  phone text,
  city text,
  role text check (role in ('parent', 'teacher')),
  avatar text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- TUTORS TABLE
create table if not exists public.tutors (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  subjects_or_skills text[] not null default '{}',
  hourly_rate numeric not null default 0,
  city text not null,
  experience text,
  description text,
  rating numeric default 0,
  review_count integer default 0,
  verified boolean default false,
  verification_status text check (verification_status in ('pending', 'approved', 'rejected')),
  id_document_url text,
  qualification_document_url text,
  verification_notes text,
  featured boolean default false,
  avatar text,
  phone text,
  teaching_mode text default 'online' check (teaching_mode in ('online', 'offline', 'both')),
  languages text[] default '{}',
  education text,
  certifications text,
  total_students integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create unique index if not exists tutors_user_id_key on public.tutors(user_id);

-- BOOKINGS TABLE
create table if not exists public.bookings (
  id uuid default gen_random_uuid() primary key,
  parent_id uuid references public.profiles(id) on delete cascade not null,
  tutor_id uuid references public.tutors(id) on delete cascade not null,
  booking_date timestamp with time zone not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected', 'cancelled', 'completed')),
  student_name text,
  parent_contact text,
  notes text,
  session_mode text not null default 'online' check (session_mode in ('online', 'offline', 'both')),
  meeting_link text,
  location text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- REVIEWS TABLE
create table if not exists public.reviews (
  id uuid default gen_random_uuid() primary key,
  parent_id uuid references public.profiles(id) on delete cascade not null,
  tutor_id uuid references public.tutors(id) on delete cascade not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- MESSAGES TABLE
create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  receiver_id uuid references public.profiles(id) on delete cascade not null,
  message text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);


-- 3. ROW LEVEL SECURITY (RLS) POLICIES

-- PROFILES
alter table public.profiles enable row level security;
create policy "Users can read their profile" on public.profiles for select using (auth.uid() = id);
create policy "Allow profile insert" on public.profiles for insert with check (true);
create policy "Users can update own profile." on public.profiles for update using (auth.uid() = id);

-- TUTORS
alter table public.tutors enable row level security;
create policy "Tutors are viewable by everyone." on public.tutors for select using (true);
create policy "Users can insert their own tutor profile." on public.tutors for insert with check (auth.uid() = user_id);
create policy "Users can update own tutor profile." on public.tutors for update using (auth.uid() = user_id);

-- BOOKINGS
alter table public.bookings enable row level security;
create policy "Parents can view their own bookings." on public.bookings for select using (auth.uid() = parent_id);
create policy "Tutors can view their own bookings." on public.bookings for select using (
  auth.uid() in (select user_id from public.tutors where id = tutor_id)
);
create policy "Parents can insert bookings." on public.bookings for insert with check (auth.uid() = parent_id);
create policy "Tutors can update bookings." on public.bookings for update using (
  auth.uid() in (select user_id from public.tutors where id = tutor_id)
);

-- REVIEWS
alter table public.reviews enable row level security;
create policy "Reviews are viewable by everyone." on public.reviews for select using (true);
create policy "Parents can insert reviews." on public.reviews for insert with check (auth.uid() = parent_id);
create policy "Parents can update own reviews." on public.reviews for update using (auth.uid() = parent_id);
create policy "Parents can delete own reviews." on public.reviews for delete using (auth.uid() = parent_id);

-- MESSAGES
alter table public.messages enable row level security;
create policy "Users can view their own messages." on public.messages for select using (auth.uid() = sender_id or auth.uid() = receiver_id);
create policy "Users can insert messages." on public.messages for insert with check (auth.uid() = sender_id);


-- 4. TRIGGERS AND FUNCTIONS

-- TRIGGER FOR UPDATING TUTOR RATING
create or replace function update_tutor_rating()
returns trigger as $$
declare
  t_id uuid;
begin
  if tg_op = 'DELETE' then
    t_id := old.tutor_id;
  else
    t_id := new.tutor_id;
  end if;

  update public.tutors
  set 
    rating = (
      select coalesce(round(avg(rating)::numeric, 1), 0)
      from public.reviews
      where tutor_id = t_id
    ),
    review_count = (
      select count(*)
      from public.reviews
      where tutor_id = t_id
    )
  where id = t_id;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$ language plpgsql security definer;

-- TRIGGER TO PREVENT ROLE OVERWRITES
create or replace function lock_user_role()
returns trigger as $$
begin
  if old.role is not null and new.role <> old.role then
    raise exception 'Role cannot be changed';
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists prevent_role_change on public.profiles;
create trigger prevent_role_change
before update on public.profiles
for each row
execute function lock_user_role();
drop trigger if exists on_review_added on public.reviews;
create trigger on_review_added
after insert or update or delete on public.reviews
for each row execute procedure update_tutor_rating();

-- RLS POLICIES FOR PROFILES TABLE
-- Ensure users can only insert their own profile row, mapped to their auth UUID.
