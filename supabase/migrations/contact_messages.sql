-- CONTACT_MESSAGES: stores every Contact Us form submission.
-- Visible only to the message author and service-role admins via Supabase dashboard.

create table if not exists public.contact_messages (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  email text not null,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'replied')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists contact_messages_created_at_idx on public.contact_messages(created_at desc);
create index if not exists contact_messages_status_idx on public.contact_messages(status);
create index if not exists contact_messages_user_id_idx on public.contact_messages(user_id);

alter table public.contact_messages enable row level security;

-- Anyone (logged in or anonymous) can submit a contact message.
drop policy if exists "Anyone can submit a contact message" on public.contact_messages;
create policy "Anyone can submit a contact message" on public.contact_messages
  for insert
  with check (
    -- If a user_id is provided, it must match the caller's auth.uid().
    -- Anonymous visitors must leave user_id null.
    (user_id is null and auth.uid() is null)
    or (user_id is not null and auth.uid() = user_id)
    or (user_id is null and auth.uid() is not null)
  );

-- Logged-in users can read their own messages.
drop policy if exists "Users can read their own contact messages" on public.contact_messages;
create policy "Users can read their own contact messages" on public.contact_messages
  for select
  using (auth.uid() is not null and auth.uid() = user_id);

-- Note: service_role bypasses RLS, so Supabase dashboard / admin can read all rows.
