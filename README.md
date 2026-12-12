# Aweek

Aweek — личный трекер задач и заметок за неделю: регистрация по email, список дел, фильтр по
статусу, сортировка, страница задачи, геймификация и заметки. React + Vite + TypeScript,
интерфейс — **shadcn/ui** (Radix) и **Tailwind CSS 4**. Логотип Aweek — в шапке приложения и
на экране входа; «Мои задачи» — заголовок списка.
В `main` данные хранятся в SQLite (`data/app.sqlite`); в ветке `feature/supabase` — в Supabase
(Auth + Postgres, RLS).

## Быстрый старт

```powershell
# в этом окружении node/pnpm не в PATH — используйте полные пути
$deps = "$env:USERPROFILE\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies"
$node = "$deps\node\bin\node.exe"

& $node "$PSScriptRoot\scripts\vite-sandbox.mjs" dev   # http://127.0.0.1:5173/
```

Или проще: `.\dev.ps1` (сам подставит путь к node). Для ветки Supabase сначала заполните
`.env.local` и примените миграции `0001`–`0004` — см. раздел ниже. При первом запуске
откроется регистрация; после неё появятся 6 демо-задач.

## Заметки за неделю

Внизу — навигация «Задачи» / «Заметки». На `/notes` одна заметка на неделю (понедельник —
ключ недели): TipTap-редактор, B/I, H1–H3, кегль, четыре цвета текста, пять пастельных
хайлайтов, автосохранение в Supabase (`weekly_notes`, миграция `0003`). В демо-режиме
заметки недоступны: они сохраняются в аккаунте.

## Команды

| Команда | Что делает |
|---|---|
| `.\dev.ps1` | dev-сервер на `http://127.0.0.1:5173/` |
| `& $node "$PWD\node_modules\typescript\bin\tsc" --noEmit` | проверка типов |
| `& $node "$PWD\scripts\run-unit-tests.mjs"` | typecheck тестов + unit-тесты (node:test) |
| `& $node "$PWD\scripts\run-tests.mjs" tests/smoke` | smoke опубликованного сайта (сеть) |
| `& $node "$PWD\scripts\run-tests.mjs" tests/integration` | RLS-проверки Supabase (сеть, тестовые аккаунты) |
| `& $node "$PWD\scripts\vite-sandbox.mjs" build` | production-сборка в `dist/` |
| `& $node "$PWD\scripts\vite-sandbox.mjs" preview` | предпросмотр сборки |

`pnpm build` / `pnpm typecheck` в этом окружении не работают без `node` в `PATH`: используйте команды выше или `.\dev.ps1`.

## Тесты

Unit-тесты на чистые функции и data-layer: `& $node "$PWD\scripts\run-unit-tests.mjs"`.
Скрипт сначала проверяет типы тестов (`tsconfig.tests.json`), затем запускает `node:test` —
без сети, Supabase и сборки (~0,1 с). Покрыты геймификация (XP, уровни, серия, дневной процент),
форматирование дат и просрочка, перевод ошибок Supabase, data-layer (маппинг строк, insert/upsert,
фильтр `user_id` и защита от ложного «сохранено»), демо-режим, редирект ссылки сброса и сортировка.

Компонентные тесты (Vitest + jsdom + Testing Library, без сети):

```powershell
& $node "$PWD\scripts\vitest-sandbox.mjs" run
```

В обычном PowerShell (без песочницы DSH) достаточно `pnpm test:component`. Проверяются
`TasksContext` (сохранение после сервера, откат XP, онбординг), `TaskListPage` (счётчики, фильтр,
валидация, двойная отправка), `TaskDetailPage` (сохранение, несохранённые изменения) и `AuthDialog`
(валидация, ошибки входа, сброс, демо-режим).

Нужен Node 24 (в проекте `v24.21.0`); unit-тесты используют встроенное удаление типов и
`--test-isolation=none`.

Отдельно, с сетью:

- `& $node "$PWD\scripts\run-tests.mjs" tests/smoke` — 5 проверок опубликованного сайта:
  200 на главной, ассеты под `/my-tasks/`, `404.html` для `/reset-password`, `/task/:id` и
  `/notes`, в бандле нет `service_role`, но есть URL Supabase;
- `& $node "$PWD\scripts\run-tests.mjs" tests/integration` — 5 RLS-проверок на реальном
  Supabase: B не видит/не меняет/не удаляет задачу A, нельзя вставить задачу с чужим `user_id`,
  B не видит/не меняет заметку A, `week_start` обязан быть понедельником, `anon` не читает
  таблицы.
  Нужны `.env.local` и `E2E_TEST_EMAIL_A/PASSWORD_A`, `E2E_TEST_EMAIL_B/PASSWORD_B`;
- `& $node "$PWD\node_modules\@playwright\test\cli.js" test` — 7 E2E-сценариев на Chromium:
  изоляция A/B и F5, удаление с отменой, прямые ссылки, демо-режим, мобильная ширина,
  заметки (навигация, форматирование, F5, прошлая неделя).
  Нужны установленный браузер (`playwright install chromium`) и те же `E2E_TEST_*`;
  в CI — из GitHub Actions Secrets, локально — из `.env.local`. В песочнице DSH запуск
  требует полного доступа, в обычном PowerShell — нет.
- `& $node "$PWD\node_modules\@playwright\test\cli.js" test tests/e2e/smoke-notes.spec.ts --reporter=list`
  — smoke заметок на опубликованном сайте. Нужны `SMOKE_TEST_EMAIL` и `SMOKE_TEST_PASSWORD`
  отдельного аккаунта; без них авторизованные проверки пропускаются. `SMOKE_BASE_URL`
  переопределяет адрес (по умолчанию `https://movi-sketch.github.io/my-tasks/`). Значения
  не коммитятся. В CI эти два секрета добавляются вручную в
  Settings → Secrets and variables → Actions (repository secrets); environment для smoke
  не нужен, deploy использует `github-pages`.
- В production-сборке `vite.config.mjs` добавляет meta CSP и Referrer-Policy; CI проверяет
  наличие CSP в `dist/index.html`. `frame-ancestors` через meta не работает — это ограничение
  GitHub Pages, для полной защиты от встраивания нужен прокси/другой хостинг.

В CI — `.github/workflows/ci.yml`: в pull request выполняются `tsc`, unit и компонентные тесты;
при push в `main` — те же проверки, затем E2E на свежесобранной версии (`vite preview`), сборка
и деплой GitHub Pages, и только после успешного `deploy` — отдельный `smoke` по опубликованному
адресу (`SMOKE_BASE_URL` из `deploy.outputs.page_url`). Ручной запуск — Actions → CI →
Run workflow.


## Что внутри

- Первый запуск — модалка «Регистрация/Вход»: email, пароль, повтор пароля.
- `/` — список задач: вкладки, сортировка, плашки по приоритету, «Создано: …», полоса геймификации.
- `/task/:id` — страница задачи: редактирование, «Выполнено», удаление, предупреждение о несохранённых изменениях.
- Добавление — диалог с полями «Название, Описание, Приоритет, Срок».
- Отметка «выполнено» — через диалог; снятие — сразу.
- Удаление с главного экрана — перетащить на корзину, подтвердить; 7 секунд доступна отмена.
- Профиль: email и «Выйти» в строке над заголовком.
- Сохранение подтверждается после ответа Supabase; при ошибке введённые значения не теряются,
  действие можно повторить.
- В ветке Supabase старые `todo.v1.*` не импортируются и остаются в браузере; новые задачи
  создаются в Supabase.

## Демо-вход

В модалке входа внизу есть «Войти в демо-режиме» — фиктивная учётная запись
`demo@example.com` / `paper1234`. Демо показывает вход, ошибки, обновление страницы и выход
без сервера, писем и Google: аккаунты и задачи лежат в `sessionStorage` (`todo.mock.*`), F5 их
сохраняет, «Выйти» очищает. Это **не защита данных**: пароль проверяется в браузере и хранится
открытым текстом — не вводите настоящий пароль. Реальные аккаунты и задачи в Supabase демо не
трогает; подробности — [PRD.md](./PRD.md), §19.

## Supabase (ветка feature/supabase)

Ветка подключает облачный Supabase (Auth + Postgres, RLS). `main` продолжает работать на SQLite
без этих настроек.

1. Скопируйте `.env.example` в `.env.local` и заполните `VITE_SUPABASE_URL` и
   `VITE_SUPABASE_PUBLISHABLE_KEY` из настроек проекта Supabase. В URL — только origin
   `https://<ref>.supabase.co`, без `/rest/v1/` и `/auth/v1/`; приложение нормализует
   случайно добавленный путь. Старый `VITE_SUPABASE_ANON_KEY` тоже поддерживается.
2. Примените по порядку `supabase/migrations/0001_init.sql`,
   `0002_text_ids_and_onboarding.sql`, `0003_weekly_notes.sql` и
   `0004_revoke_anon_select.sql` в SQL Editor.
   Сводный снимок схемы — `supabase/schema.sql`; для dbdiagram.io — `supabase/schema.dbml`.
3. Для широкого доступа включите **Authentication → Providers → Email → Confirm email**;
   приложение возвращает подтверждение на `BASE_URL`. Для локальной демонстрации можно
   оставить подтверждение выключенным. Минимальная длина пароля — 8–12 символов.
4. `service_role`/secret key, пароль БД и Google Client Secret не добавляйте в `.env.local`,
   `VITE_*` и Git: для скрипта миграции используйте отдельную переменную окружения.

Для E2E/RLS добавьте в `.env.local` (или в GitHub Actions Secrets) `E2E_TEST_EMAIL_A`,
`E2E_TEST_PASSWORD_A`, `E2E_TEST_EMAIL_B`, `E2E_TEST_PASSWORD_B`; для smoke — `SMOKE_TEST_EMAIL`
и `SMOKE_TEST_PASSWORD`. Значения не коммитятся.

Демо-режим и `main` не используют Supabase. Подробности — [PRD.md](./PRD.md), §21.

## Публикация на GitHub Pages

Демо-версия ветки `feature/supabase` публикуется как статический сайт:
**https://movi-sketch.github.io/my-tasks/** (project site, PRD §24). `main` остаётся локальной
версией на SQLite.

1. Репозиторий `movi-sketch/my-tasks` должен быть **публичным** — на бесплатном плане Pages
   работает только для публичных репозиториев. В Settings → Pages источник — «GitHub Actions».
2. В Settings → Secrets and variables → Actions добавьте `VITE_SUPABASE_URL` и
   `VITE_SUPABASE_PUBLISHABLE_KEY`. Publishable key публичен по назначению, защита — RLS;
   service role key в CI не добавляется.
3. Туда же добавьте `E2E_TEST_EMAIL_A`/`E2E_TEST_PASSWORD_A` и
   `E2E_TEST_EMAIL_B`/`E2E_TEST_PASSWORD_B` для E2E/RLS, а также `SMOKE_TEST_EMAIL`/
   `SMOKE_TEST_PASSWORD` для smoke. Это repository secrets; environment для smoke не нужен.
4. Push в `main` запускает `.github/workflows/ci.yml`: `test` → `e2e` → `build` → `deploy` →
   `smoke`. Ручной запуск — Actions → CI → Run workflow.
5. В Supabase → Authentication → URL Configuration задайте Site URL
   `https://movi-sketch.github.io/my-tasks/` и Redirect URLs:
   `https://movi-sketch.github.io/my-tasks/`,
   `https://movi-sketch.github.io/my-tasks/reset-password`,
   `https://movi-sketch.github.io/my-tasks/auth/confirm`,
   `http://127.0.0.1:5173/`, `http://127.0.0.1:5173/reset-password`,
   `http://127.0.0.1:5173/auth/confirm`.
   Google-вход в проекте не используется — Google Cloud OAuth-клиент не нужен. Проверьте
   шаблон письма восстановления (`{{ .ConfirmationURL }}`) и ссылку из нового письма.
6. Для широкого доступа включите **Authentication → Providers → Email → Confirm email**;
   для локальной демонстрации можно оставить выключенным. Защита `main` и пересоздание
   репозитория для старого SHA описаны в [SECURITY-AUDIT.md](./SECURITY-AUDIT.md).

Сборка для Pages идёт с `VITE_BASE=/my-tasks/`: Vite ставит префикс путям ассетов, роутер
получает `basename`, а копия `index.html` в `dist/404.html` отдаёт приложение при прямом
заходе на `/task/:id` и `/reset-password`. Ссылка сброса пароля строится от
`window.location.origin + BASE_URL`, поэтому работает и локально, и на Pages.

## Регистрация и сброс пароля

Регистрация — email и пароль 8–128 символов. Для широкого доступа включите подтверждение
email в Supabase; для локальной демонстрации его можно оставить выключенным. После
подтверждения Supabase возвращает на `BASE_URL`, приложение подхватывает сессию.

Сброс пароля: в режиме «Вход» нажмите «Забыли пароль?», укажите email — Supabase отправит письмо
со ссылкой на `/reset-password`, где задаётся новый пароль.

В Supabase → Authentication → URL Configuration укажите:

- Site URL: `http://127.0.0.1:5173`;
- Redirect URL: `http://127.0.0.1:5173/reset-password` и
  `http://127.0.0.1:5173/auth/confirm` (или `http://127.0.0.1:5173/**`).

Для проверки нужен реальный почтовый ящик: `@example.com` письма не получит. Встроенная почта
Supabase имеет лимиты; для постоянной работы понадобится свой SMTP.

## Стек и дизайн

- React 19, Vite 8, TypeScript 5.9, Tailwind CSS 4 (`@tailwindcss/vite`).
- shadcn/ui: кнопки, поля, селект, чекбоксы, вкладки, меню, диалоги, бейдж, алерт, тост.
- В `main`: Node.js HTTP + `node:sqlite`, пароли — `scrypt`, сессии — httpOnly-cookie. В ветке
  `feature/supabase`: Supabase Auth и Postgres, доступ по RLS.
- Шрифты: Cormorant Garamond для заголовков и крупных цифр, Inter для интерфейса — локально через `@fontsource`.
- Цвета, типографика и запреты — [DESIGN.md](./DESIGN.md); объём и сценарии — [PRD.md](./PRD.md); архитектура — [ARCHITECTURE.md](./ARCHITECTURE.md).

## Особенности окружения

- `nodeLinker: hoisted` в `pnpm-workspace.yaml` — иначе ESM не находит пакеты через junction-ссылки.
- `scripts/vite-sandbox.mjs` — обёртка, включающая ветку Vite без вызова `net use`.
- `data/app.sqlite` — база `main`; каталог `data/` в `.gitignore`. В ветке Supabase файл остаётся
  резервной копией и в рантайме не используется.
- В ветке Supabase отдельного API нет: браузер ходит в Supabase напрямую по anon-ключу и RLS.
- Планы итераций: [PLAN.md](./PLAN.md), [PLAN-02.md](./PLAN-02.md), [PLAN-03.md](./PLAN-03.md), [PLAN-04.md](./PLAN-04.md), [PLAN-05.md](./PLAN-05.md), [PLAN-07.md](./PLAN-07.md), [PLAN-08.md](./PLAN-08.md).
