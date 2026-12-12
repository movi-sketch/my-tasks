# Инструкции проекта: Aweek («Мои задачи»)

Локальное демо-приложение — личный трекер задач. Работаем **локально**. С 2026-12-11 демо-версия
ветки `feature/supabase` публикуется на GitHub Pages (PRD §24); `main` по-прежнему не публикуется.

## Источник истины

Объём, данные и сценарии зафиксированы в [PRD.md](./PRD.md); фактическая структура — в [ARCHITECTURE.md](./ARCHITECTURE.md). Не добавлять функции и не менять согласованные решения без обсуждения. Ход работы ведётся в разделе «Ход работы» файла PRD.md — обновлять его при завершении этапов.

## Что это

Aweek — React + Vite + TypeScript SPA: личный трекер задач и заметок за неделю. В `main`
аккаунты и данные — в SQLite `data/app.sqlite` и локальном Node API; `localStorage` — только
импорт/backup.
В ветке `feature/supabase` аккаунты и данные — в Supabase (Auth + Postgres, RLS), отдельного API нет, PRD §21.
Два экрана списка и задачи плюс экран заметок за неделю `/notes`; добавление — в модальном окне;
при старте без сессии — вход/регистрация. Внизу — навигация «Задачи» / «Заметки».
Есть демо-вход с вымышленными данными (PRD §19): он пишет только в `sessionStorage`, не трогает SQLite и не является защитой данных.

## Команды

Node.js и pnpm в этой системе **не в PATH**, используются полные пути:

```powershell
$deps = "$env:USERPROFILE\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies"
$node = "$deps\node\bin\node.exe"

# зависимости уже установлены; pnpm install без согласования не запускать:
# смена store может дать ERR_PNPM_UNEXPECTED_STORE

# проверка типов
& $node "$PWD\node_modules\typescript\bin\tsc" --noEmit

# unit-тесты (без сети и сборки); сами проверяют типы tests/
& $node "$PWD\scripts\run-unit-tests.mjs"

# smoke опубликованного сайта и RLS Supabase (нужны сеть и .env.local)
& $node "$PWD\scripts\run-tests.mjs" tests/smoke
& $node "$PWD\scripts\run-tests.mjs" tests/integration

# компонентные тесты (Vitest + jsdom) в песочнице
& $node "$PWD\scripts\vitest-sandbox.mjs" run

# E2E (Chromium, опубликованный сайт); в песочнице нужен danger-full-access
& $node "$PWD\node_modules\@playwright\test\cli.js" test

# сборка (через обёртку, см. ниже)
& $node "$PWD\scripts\vite-sandbox.mjs" build

# сборка для GitHub Pages (PRD §24): префикс путей /my-tasks/
$env:VITE_BASE = '/my-tasks/'; & $node "$PWD\scripts\vite-sandbox.mjs" build; Remove-Item Env:VITE_BASE

# dev-сервер на http://127.0.0.1:5173/ — удобнее всего через .\dev.ps1
& $node "$PWD\scripts\vite-sandbox.mjs" dev --host 127.0.0.1 --port 5173
```

`pnpm dev` / `pnpm build` / `pnpm typecheck` в этом окружении не работают напрямую: без `node`
в PATH скрипты не находят интерпретатор. Используйте `.\dev.ps1` или прямые вызовы выше.

## Особенности окружения (важно)

- **`nodeLinker: hoisted`** в `pnpm-workspace.yaml`. Песочница не даёт пользоваться junction-ссылками
  на глобальный store: ESM не находит пакеты (`ERR_MODULE_NOT_FOUND`). При смене раскладки
  `node_modules` нужно переустанавливать зависимости с этим параметром.
- **`pnpm add`/`install` в этой песочнице практически зависает:** pnpm 11 проверяет каждый пакет
  локфайла через реестр, массовые запросы обрываются, а hoisted-раскладка пересоздаёт весь
  `node_modules`. Для `@supabase/supabase-js` пакеты добавлены вручную; lockfile корректен.
  Не переустанавливайте зависимости без необходимости.
- **`scripts/vite-sandbox.mjs`** — обёртка запуска Vite. На Windows Vite один раз вызывает
  `exec("net use")`, песочница запрещает такой дочерний процесс (`spawn EPERM`), и запуск падает
  до сборки. Обёртка заставляет Vite выбрать встроенную ветку без этого вызова.
  Обёртка не меняет поведение приложения — только способ запуска.
- **TypeScript 5.9.3**, не 7: у 7-й версии нет платформенного бинарника в этой установке pnpm.
- **`git` не в PATH** — установлен вместе с GitHub Desktop; репозиторий инициализирован, ветки `main` и `feature/supabase`.
- **Headless Chrome** запускается только с `danger-full-access`: песочница блокирует именованные
  каналы, нужные Chrome для внутренних процессов. Проверка сценария делалась через CDP на порту 9222.

## Структура

```
index.html            — точка входа, lang="ru"
components.json       — конфиг shadcn (style new-york, алиасы @/…)
.env.example          — образец переменных Supabase (без значений)
dev.ps1               — запуск dev-сервера с путём к node
scripts/vite-sandbox.mjs — запуск Vite в песочнице
scripts/run-unit-tests.mjs — typecheck тестов + запуск unit-тестов (node:test)
scripts/run-tests.mjs — запуск произвольного каталога тестов (smoke, integration)
scripts/vitest-sandbox.mjs — запуск Vitest в песочнице
tests/unit/            — unit-тесты: чистые функции, data-layer, демо-режим
tests/component/       — компонентные тесты (Vitest + jsdom + Testing Library)
tests/integration/     — RLS-проверки на реальном Supabase (сеть, .env.local)
tests/smoke/           — проверки опубликованного GitHub Pages (сеть)
tests/e2e/             — Playwright E2E на Chromium (сеть, тестовые аккаунты)
vitest.config.ts       — конфиг компонентных тестов
playwright.config.ts   — конфиг E2E (GitHub Pages или vite preview в CI)
tsconfig.tests.json    — отдельная проверка типов тестов
.github/workflows/ci.yml — CI: проверки в PR, E2E и деплой GitHub Pages после них
vite.config.mjs       — React + @tailwindcss/vite, alias @ → src
tsconfig.json         — paths "@/*"
pnpm-workspace.yaml   — nodeLinker: hoisted, verifyDepsBeforeRun: false
src/index.css         — Tailwind 4 + токены темы из DESIGN.md
src/styles.css        — только собственный каркас (страница, плашка, корзина, пустые состояния, полоса геймификации)
src/main.tsx          — bootstrap, шрифты Inter + Cormorant Garamond, BrowserRouter
src/App.tsx           — AuthGate, профиль, маршруты (/ , /notes, /task/:id, fallback -> /), BottomNav, Toaster
src/types.ts          — Task (включая completedAt), Priority, Filter, SortMode, подписи приоритетов
src/seed.ts           — демо-задачи для первого запуска
src/storage.ts        — импорт старых localStorage-данных и backup; ключи tasks/gamification
src/mock.ts           — демо-вход и демо-данные в sessionStorage; не защита (PRD §19)
src/gamification.ts   — чистая логика XP, уровня, дневного процента и страйка
src/format.ts         — форматирование дат, определение просрочки
src/lib/utils.ts      — cn() для классов
src/lib/supabase.ts   — клиент Supabase из VITE_SUPABASE_*
src/lib/supabaseData.ts — задачи, геймификация и онбординг через PostgREST
src/lib/recovery.ts   — редирект ссылки восстановления (чистая функция)
src/lib/singleFlight.ts — одна операция с повтором после ошибки
src/lib/sort.ts       — сортировка задач
src/lib/week.ts       — ключ недели, границы и подпись
src/lib/weeklyNotes.ts — загрузка/сохранение заметки (JSONB)
src/lib/noteStyles.ts — фиксированные цвета, хайлайты и кегли заметки
src/lib/authErrors.ts — перевод ошибок Supabase Auth
src/lib/errors.ts     — ApiError для демо-режима
src/hooks/use-toast.ts — очередь тостов shadcn
src/context/AuthContext.tsx — сессия, регистрация, вход, выход
src/context/TasksContext.tsx — задачи, геймификация, Supabase-синхронизация, undo
src/context/ToastContext.tsx — обёртка showToast(text, action) поверх shadcn Toast
src/pages/            — TaskListPage, TaskDetailPage, WeeklyNotesPage, ResetPasswordPage
src/components/       — AuthDialog, ProfileBar, BrandLogo, BottomNav, GamificationStrip, Modal, TaskForm, TaskRow, StatusTabs, SortMenu, TrashZone, StorageNotice, EmptyState
src/components/notes/ — NoteEditor (TipTap), NoteToolbar
server/api.mjs        — HTTP API, SQLite, scrypt, сессии (только в main; в ветке удалён)
supabase/migrations/  — SQL-схема, RLS, триггер gamification, weekly_notes (0003), права (0004)
supabase/schema.sql   — сводный снимок схемы для ревью и нового проекта
supabase/schema.dbml  — та же схема для визуализации в dbdiagram.io
data/app.sqlite       — база main; в ветке Supabase — резервная копия
src/components/ui/    — компоненты shadcn: button, input, textarea, label, checkbox, select, tabs, dropdown-menu, dialog, badge, alert, toast, toaster
screenshots/          — снимки экранов (артефакты проверки)
```

## Правила

- UI-компоненты — **shadcn/ui** (на Radix), иконки — **lucide**. Свои компоненты — только там, где нет аналога (плашка задачи, корзина, пустые состояния, каркас страницы).
- Интерфейс на русском языке.
- Данные — на локальном сервере в SQLite (`main`). Исключение — ветка `feature/supabase`: Supabase (Auth + Postgres, RLS), PRD §21; это единственное согласованное исключение из правила «без внешней сети». Ключи — только в `.env.local` (локально) или в GitHub Actions Secrets (публикация демо, PRD §24); service role key не попадает в клиент и репозиторий.
- `localStorage` — импорт старых задач, backup и сессия Supabase (только в ветке `feature/supabase`); демо-режим — `sessionStorage`, PRD §19.
- Визуальный язык — строго по [DESIGN.md](./DESIGN.md): цвета, типографика, отступы, скругления, запреты.
- Тесты пишутся: unit на чистые функции и data-layer — `scripts/run-unit-tests.mjs` (node:test, без сети); компонентные — Vitest + jsdom (`scripts/vitest-sandbox.mjs` в песочнице); smoke опубликованного сайта, RLS-интеграция и Playwright E2E — отдельными командами (сеть, `.env.local`, тестовые аккаунты). Тесты не отменяют ручной сценарий из PRD.
- `git` не в PATH (есть в GitHub Desktop) — репозиторий инициализирован, ветки `main` и `feature/supabase`.

## Перед изменением интерфейса

Перед любым изменением интерфейса — **кода, стилей, компонентов, текстов или скриншотов** — обязательно прочитать [PRD.md](./PRD.md) и [DESIGN.md](./DESIGN.md):

- в PRD.md — функции, тексты, сценарий, схема данных, разделы 12 «Геймификация» и 15 «Аккаунт и сервер»: их нельзя менять без согласования;
- в DESIGN.md — сначала раздел «История версий», затем **актуальный раздел «Версия 2.0»**: цвета, типографика, отступы, скругления, тени, компоненты и раздел «Don't». Версия 1.0 сохранена как история, переписывать её нельзя;
- если PRD.md и DESIGN.md противоречат друг другу — **остановиться, перечислить противоречия пользователю и получить решение**, а не выбирать молча;
- если задача требует отступить от DESIGN.md или PRD.md — сначала обсудить с пользователем, затем зафиксировать решение в PLAN/PRD, и только после этого писать код.

«На глаз» и «по вкусу» стили не меняются. История версий в DESIGN.md и разделы PRD.md не удаляются: новые решения добавляются с датой и статусом.
