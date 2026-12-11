-- 0002: текстовые ID задач и признак онбординга.
-- Применять после 0001 в SQL Editor Supabase.

begin;

alter table public.tasks drop constraint if exists tasks_pkey;
alter table public.tasks alter column id drop default;
alter table public.tasks alter column id type text using id::text;
alter table public.tasks add constraint tasks_pkey primary key (user_id, id);

alter table public.tasks alter column user_id set default auth.uid();
alter table public.gamification alter column user_id set default auth.uid();

alter table public.gamification
  add column if not exists onboarded boolean not null default false;

commit;
