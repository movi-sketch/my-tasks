-- Схема Supabase для ветки feature/supabase.
-- Применять в SQL Editor проекта Supabase. Повторный запуск безопасен.

create extension if not exists pgcrypto;

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 500),
  description text not null default '',
  priority text not null check (priority in ('low', 'normal', 'high')),
  due_date date,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  position integer not null default 0
);

create index if not exists tasks_user_position_idx on public.tasks (user_id, position);

alter table public.tasks enable row level security;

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

create table if not exists public.gamification (
  user_id uuid primary key references auth.users (id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  awarded jsonb not null default '{}'::jsonb,
  streak integer not null default 0 check (streak >= 0),
  last_active_date date
);

alter table public.gamification enable row level security;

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

-- Строки для аккаунтов, созданных до применения миграции.
insert into public.gamification (user_id)
select id from auth.users
on conflict (user_id) do nothing;

-- Доступ к таблицам для ролей Supabase. Строки ограничивает RLS:
-- anon без входа видит только пустой результат, authenticated — свои строки.
grant usage on schema public to anon, authenticated;

grant select on public.tasks to anon;
grant select, insert, update, delete on public.tasks to authenticated;
grant select on public.gamification to anon;
grant select, insert, update, delete on public.gamification to authenticated;

grant all on public.tasks, public.gamification to service_role;
