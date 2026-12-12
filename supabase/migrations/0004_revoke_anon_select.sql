-- 0004: минимум прав для anon. RLS и так возвращал 0 строк, но select-гранты
-- были лишней поверхностью. Применять после 0003.

begin;

revoke select on public.tasks from anon;
revoke select on public.gamification from anon;

commit;
