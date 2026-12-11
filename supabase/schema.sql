-- «Мои задачи» — согласованная схема Supabase (ветка feature/supabase).
-- Снимок применённых миграций 0001 + 0002 + 0003. Источник истины — supabase/migrations/.
--
-- Для нового проекта: выполнить целиком в SQL Editor.
-- В текущем проекте уже применено; повторный запуск безопасен, но тип tasks.id
-- на существующей таблице не меняет — для этого есть 0002.

begin;

create table if not exists public.tasks (
  id text not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 500),
  description text not null default '',
  priority text not null check (priority in ('low', 'normal', 'high')),
  due_date date,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  position integer not null default 0,
  constraint tasks_pkey primary key (user_id, id)
);

create index if not exists tasks_user_position_idx on public.tasks (user_id, position);

create table if not exists public.gamification (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  awarded jsonb not null default '{}'::jsonb,
  streak integer not null default 0 check (streak >= 0),
  last_active_date date,
  onboarded boolean not null default false
);

alter table public.tasks alter column user_id set default auth.uid();
alter table public.gamification alter column user_id set default auth.uid();
alter table public.gamification
  add column if not exists onboarded boolean not null default false;

-- Еженедельные заметки: одна строка на пару user_id + week_start (понедельник).
create table if not exists public.weekly_notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start date not null,
  content jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint weekly_notes_pkey primary key (user_id, week_start),
  constraint weekly_notes_monday check (extract(isodow from week_start) = 1)
);

alter table public.tasks enable row level security;
alter table public.gamification enable row level security;
alter table public.weekly_notes enable row level security;

-- Задачи: владелец читает и меняет только свои строки.
drop policy if exists tasks_select_own on public.tasks;
create policy tasks_select_own on public.tasks
  for select using (auth.uid() = user_id);

drop policy if exists tasks_insert_own on public.tasks;
create policy tasks_insert_own on public.tasks
  for insert with check (auth.uid() = user_id);

drop policy if exists tasks_update_own on public.tasks;
create policy tasks_update_own on public.tasks
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists tasks_delete_own on public.tasks;
create policy tasks_delete_own on public.tasks
  for delete using (auth.uid() = user_id);

-- Геймификация: одна строка на пользователя, доступ — только владельцу.
drop policy if exists gamification_select_own on public.gamification;
create policy gamification_select_own on public.gamification
  for select using (auth.uid() = user_id);

drop policy if exists gamification_insert_own on public.gamification;
create policy gamification_insert_own on public.gamification
  for insert with check (auth.uid() = user_id);

drop policy if exists gamification_update_own on public.gamification;
create policy gamification_update_own on public.gamification
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists gamification_delete_own on public.gamification;
create policy gamification_delete_own on public.gamification
  for delete using (auth.uid() = user_id);

-- Заметки: только владелец.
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

-- Строка геймификации создаётся при регистрации.
create or replace function public.create_gamification_for_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.gamification (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.create_gamification_for_user();

-- Строки для аккаунтов, созданных до применения схемы.
insert into public.gamification (user_id)
select id from auth.users
on conflict (user_id) do nothing;

-- Права Data API: anon только читает (RLS вернёт 0 строк), authenticated — CRUD,
-- service_role — полный доступ для миграции.
grant usage on schema public to anon, authenticated;

grant select on public.tasks to anon;
grant select, insert, update, delete on public.tasks to authenticated;
grant select on public.gamification to anon;
grant select, insert, update, delete on public.gamification to authenticated;
grant select, insert, update, delete on public.weekly_notes to authenticated;

grant all on public.tasks, public.gamification, public.weekly_notes to service_role;

commit;
