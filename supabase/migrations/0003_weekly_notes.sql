-- 0003: еженедельные заметки. Применять после 0002 в SQL Editor Supabase.
-- Одна неделя = одна заметка; week_start — понедельник (ISO).

begin;

create table if not exists public.weekly_notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start date not null,
  content jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint weekly_notes_pkey primary key (user_id, week_start),
  constraint weekly_notes_monday check (extract(isodow from week_start) = 1)
);

alter table public.weekly_notes enable row level security;

drop policy if exists weekly_notes_select_own on public.weekly_notes;
create policy weekly_notes_select_own on public.weekly_notes
  for select using (auth.uid() = user_id);

drop policy if exists weekly_notes_insert_own on public.weekly_notes;
create policy weekly_notes_insert_own on public.weekly_notes
  for insert with check (auth.uid() = user_id);

drop policy if exists weekly_notes_update_own on public.weekly_notes;
create policy weekly_notes_update_own on public.weekly_notes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists weekly_notes_delete_own on public.weekly_notes;
create policy weekly_notes_delete_own on public.weekly_notes
  for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.weekly_notes to authenticated;
grant all on public.weekly_notes to service_role;

commit;
