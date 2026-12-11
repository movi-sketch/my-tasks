# ARCHITECTURE.md — «Мои задачи»

Статус: ветка `feature/supabase` — Supabase Auth + Postgres (RLS); `main` — локальный Node API и SQLite.  
Связанные документы: [PRD.md](./PRD.md), [DESIGN.md](./DESIGN.md), [AGENTS.md](./AGENTS.md), [PLAN-05.md](./PLAN-05.md).

## 1. Что это

SPA на React + Vite + TypeScript. В `main` данные хранит локальный сервер на Node.js и SQLite
(`data/app.sqlite`); в ветке `feature/supabase` — Supabase Auth и Postgres, отдельного API нет.

Маршруты:

- `/` — список задач, вкладки, сортировка, геймификация;
- `/task/:id` — страница одной задачи;
- `/reset-password` — новый пароль по ссылке Supabase Auth;
- `/api/auth/*`, `/api/state` — API `main`; в ветке Supabase не используются.

При отсутствии сессии показывается модалка «Регистрация/Вход».

## 2. Части приложения

| Часть | Ответственность | Где |
|---|---|---|
| Точка входа | React, шрифты, стили | [main.tsx](src/main.tsx) |
| Маршруты и gate | `/`, `/task/:id`, AuthGate | [App.tsx](src/App.tsx#L13) |
| Страницы | список и задача | [TaskListPage.tsx](src/pages/TaskListPage.tsx), [TaskDetailPage.tsx](src/pages/TaskDetailPage.tsx) |
| Компоненты | геймификация, строки, вкладки, форма, модалки, корзина, auth | [components](src/components) |
| Авторизация | сессия, регистрация, вход, выход | [AuthContext.tsx](src/context/AuthContext.tsx), [AuthDialog.tsx](src/components/AuthDialog.tsx) |
| Состояние задач | задачи + геймификация + синхронизация | [TasksContext.tsx](src/context/TasksContext.tsx#L75) |
| Доменная логика | XP, уровень, дневной процент, серия | [gamification.ts](src/gamification.ts) |
| Клиент Supabase | Auth, задачи, геймификация, RLS | [supabase.ts](src/lib/supabase.ts), [supabaseData.ts](src/lib/supabaseData.ts) |
| Ошибки входа | перевод ошибок Supabase | [authErrors.ts](src/lib/authErrors.ts) |
| API-клиент `main` | запросы к `/api` | `src/api.ts` — только в `main` |
| Сервер `main` | HTTP, SQLite, scrypt, сессии | `server/api.mjs` — только в `main` |
| Импорт старых данных (`main`) | чтение localStorage и backup | [storage.ts](src/storage.ts) |
| Демо-вход | фиктивные аккаунты и задачи в sessionStorage | [mock.ts](src/mock.ts) |
| UI-кит | shadcn/ui, Radix, lucide | [components/ui](src/components/ui) |

Порядок провайдеров:

```text
main.tsx
  └─ App
      └─ AuthProvider
          └─ AuthGate
              └─ ToastProvider
                  └─ TasksProvider
                      ├─ ProfileBar
                      ├─ StorageNotice
                      ├─ Routes
                      └─ Toaster
```

## 3. Сущности

### 3.1. User

| Поле | Тип | Обязательность | Смысл |
|---|---|---|---|
| `id` | string | да | UUID пользователя |
| `email` | string | да, уникальный | логин; хранится в нижнем регистре |
| `password_hash` | string | да | `scrypt`-хеш, не пароль |
| `created_at` | ISO | да | дата регистрации |

### 3.2. Session

| Поле | Тип | Смысл |
|---|---|---|
| `id` | string | UUID сессии |
| `user_id` | string → users.id | владелец |
| `token_hash` | string | SHA-256 от cookie-токена |
| `expires_at` | ISO | срок 30 дней |
| `created_at` | ISO | создание |

### 3.3. Task

| Поле | Тип | Обязательность | Смысл |
|---|---|---|---|
| `id` | string | да | ID задачи в пределах пользователя |
| `title` | string | да, непустой | название |
| `description` | string | нет | описание |
| `priority` | `low` / `normal` / `high` | да | приоритет |
| `dueDate` | `YYYY-MM-DD` / null | нет | срок |
| `done` | boolean | да | выполнена |
| `createdAt` | ISO | да | создание |
| `completedAt` | ISO / null | нет | текущее закрытие |

`Task` — модель клиента и API: поля `position` в ней нет. Одноимённая колонка
`tasks.position` служебная: `PUT /api/state` присваивает её по индексу массива,
`GET /api/state` её не отдаёт, выборка идёт `ORDER BY position ASC`.

### 3.4. Gamification

| Поле | Тип | Смысл |
|---|---|---|
| `user_id` | string → users.id | владелец |
| `xp` | number | всего опыта |
| `awarded` | JSON `taskId → XP` | журнал наград |
| `streak` | number | серия дней |
| `lastActiveDate` | `YYYY-MM-DD` / null | последняя активность |

### 3.5. Не сохраняется на сервере

`Filter`, `SortMode`, состояние формы, `RemovedTask` для undo, `StorageIssue`. Это UI-состояние.
Демо-данные (`todo.mock.*` в `sessionStorage`) — вымышленные, к серверу не относятся и в SQLite не попадают.

## 4. Связи

- `users 1 → * tasks` и `users 1 → 1 gamification`.
- `users 1 → * sessions`.
- `tasks.id` уникален внутри `user_id`; общий ключ — `(user_id, id)`.
- `gamification.awarded` хранит ID задач, включая удалённые.
- `Task.completedAt` — локальный день закрытия.
- `lastActiveDate` — самостоятельная дата.
- `email` не хранится в задачах.

## 5. Схема 1 — данные и связи

```text
SQLite data/app.sqlite
│
├── users
│     id, email (unique), password_hash, created_at
│        │
│        ├── sessions: user_id → users.id, token_hash, expires_at
│        │
│        ├── tasks: user_id → users.id
│        │     id, title, description, priority, due_date,
│        │     done, created_at, completed_at, position
│        │
│        └── gamification: user_id → users.id
│              xp, awarded_json, streak, last_active_date
│
└── JSON awarded: { <Task.id> → XP }
       может содержать ID удалённых задач

Браузер:
localStorage
├── todo.v1.tasks.local-backup
├── todo.v1.gamification.local-backup
└── todo.v1.tasks.broken

sessionStorage (только демо-режим)
├── todo.mock.users
├── todo.mock.session
├── todo.mock.tasks
└── todo.mock.gamification
```

## 6. Схема 2 — от «Добавить задачу» до записи и удаления

```text
СОЗДАНИЕ
[+ Добавить задачу] → модалка → TaskForm
→ [Добавить] → handleCreate
   ├─ title.trim() пустой → ошибка, стоп
   └─ addTask()
        Task {
          id: UUID, title, description, priority,
          dueDate: null|"YYYY-MM-DD", done: false,
          createdAt: now, completedAt: null
        }
→ setTasks([new, ...prev])
→ список + пересчёт процента (XP не меняется)
→ useEffect → PUT /api/state
→ SQLite: tasks текущего user_id
→ RESULT: задача в списке; после reload остаётся

УДАЛЕНИЕ
[перетащить задачу на корзину] → drop → taskToDelete
→ диалог «Удалить задачу?» → removeTask(id)
   ├─ setTasks(без задачи)
   └─ вернуть { task, index } для undo
→ PUT /api/state → SQLite без задачи
→ RESULT: задачи нет; после reload её нет
→ тост «Задача удалена · Отменить» (7 с)
   → restoreTask({ task, index }) → PUT /api/state
```

Геймификация при создании и удалении не начисляет и не отзывает XP; процент пересчитывается. При удалении закрытой задачи XP и серия сохраняются.

Демо-вход идёт мимо API:

```text
ДЕМО-ВХОД (без сервера)
[Войти в демо-режиме] → demoLogin() из src/mock.ts
   ├─ аккаунт demo@example.com / paper1234; иначе ApiError 401
   └─ sessionStorage: todo.mock.users, todo.mock.session
→ TasksProvider (isDemo): todo.mock.tasks / todo.mock.gamification
   ├─ данных нет → seedTasks() + migrateGamification()
   └─ изменения задач → sessionStorage
→ RESULT: приложение работает без /api; F5 сохраняет, «Выйти» очищает todo.mock.*
```

## 7. Авторизация и API (main)

Раздел описывает `main`. В ветке `feature/supabase` вход и данные идут через Supabase — §12.

- `POST /api/auth/register` — email + пароль; проверка формата, уникальности, `scrypt`, сессия.
- `POST /api/auth/login` — проверка пароля, новая сессия.
- `POST /api/auth/logout` — удаление сессии и cookie.
- `GET /api/auth/me` — `{ user }` или `{ user: null }`.
- `GET /api/state` — задачи и геймификация текущего пользователя.
- `PUT /api/state` — полное состояние текущего пользователя.

Пароль: 8–128 символов, `scrypt` + соль.  
Cookie: `HttpOnly`, `SameSite=Lax`, 30 дней.  
В dev API поднимается Vite-плагином на том же `127.0.0.1:5173`; для production нужен отдельный сервер.

## 8. Импорт старых данных (main)

В ветке Supabase `todo.v1.*` не импортируются и не очищаются: старые записи остаются в
браузере, новые задачи пишутся в Supabase. Шаги 1–7 ниже описывают `main`.

1. После входа клиент получает `/api/state`.
2. Если серверный профиль пуст, читает старые `todo.v1.tasks`/`todo.v1.gamification` без пересева.
3. Задачи без `completedAt` получают `createdAt` (для выполненных).
4. Если gamification нет, XP собирается из выполненных задач.
5. Состояние отправляется на сервер.
6. Локальные ключи копируются в `.local-backup` и удаляются из активных.
7. Если импорт не удался, локальные данные не удаляются.

## 9. Ограничения текущей реализации

- Нет подтверждения email, восстановления пароля, OAuth и смены пароля.
- Нет переключателя профилей: один активный аккаунт на браузер.
- API в dev-режиме живёт в Vite-плагине; production-сервер не настроен.
- Задачи и геймификация сохраняются двумя отдельными операциями в одной транзакции `PUT`, но клиент отправляет всё состояние целиком; конкурентные вкладки могут перезаписать друг друга.
- Нет синхронизации между вкладками через `storage`.
- SQLite и сервер локальные; нет деплоя, резервного копирования и миграций версий БД.
- Нет истории закрытий: `completedAt` хранит только текущее.
- При повреждении gamification XP пересобирается по текущим задачам, серия сбрасывается; XP удалённых задач теряется.
- Нет поиска, категорий, подзадач, тегов.
- Перетаскивание — мышь/трекпад; отдельной кнопки удаления в строке нет.
- Адаптив ограничен шириной 620px.
- Нет автотестов; проверка — `tsc`, build, CDP-сценарий.
- Локальный сервер не является production-защитой: нет rate limiting, CSRF-токена, email-верификации.
- Демо-режим — имитация: пароли лежат в `sessionStorage` открытым текстом, сессия живёт до закрытия вкладки; это не защита и не аутентификация (PRD §19).

## 10. Предложения на будущее (не реализовано)

- подтверждение email и восстановление пароля;
- CSRF-токены и rate limiting;
- отдельный production-сервер и миграции БД;
- синхронизация вкладок и optimistic locking;
- экспорт/импорт и регулярные backup;
- история XP и восстановление удалённых наград;
- кнопка удаления для тач-устройств;
- автотесты и аудит доступности.

## 11. Точки изменения

| Что меняется | Где |
|---|---|
| Auth API и БД | [server/api.mjs](server/api.mjs) |
| Клиент API | [api.ts](src/api.ts) |
| Сессия и вход | [AuthContext.tsx](src/context/AuthContext.tsx), [AuthDialog.tsx](src/components/AuthDialog.tsx) |
| Задачи и синхронизация | [TasksContext.tsx](src/context/TasksContext.tsx) |
| Старые данные | [storage.ts](src/storage.ts) |
| Геймификация | [gamification.ts](src/gamification.ts) |
| Демо-вход | [mock.ts](src/mock.ts), [AuthContext.tsx](src/context/AuthContext.tsx), [TasksContext.tsx](src/context/TasksContext.tsx) |
| UI | [TaskListPage.tsx](src/pages/TaskListPage.tsx), [TaskDetailPage.tsx](src/pages/TaskDetailPage.tsx) |

## 12. Supabase (ветка feature/supabase)

Реализовано 2026-12-11: браузер → Supabase Auth (JWT) → PostgREST/Postgres под RLS. Node API и
SQLite в этой ветке не участвуют; они остаются в `main` как рабочая версия и резервная копия.

| Часть | Ответственность |
|---|---|
| `src/lib/supabase.ts` | клиент из `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` |
| `src/lib/supabaseData.ts` | выборка и запись задач, геймификации, онбординг |
| `src/context/AuthContext.tsx` | Supabase Auth, сессия, вход/выход |
| `src/context/TasksContext.tsx` | задачи и геймификация через PostgREST |
| `supabase/migrations/` | таблицы, RLS, триггер gamification, GRANT-права, `0002` — text-ID и `onboarded` |

Задачи и геймификация принадлежат `auth.uid()`; RLS не пускает к чужим строкам. Заказ задач
идёт по `created_at`, колонка `position` осталась от `main` и в ветке не используется.
Регистрация и восстановление пароля — Supabase Auth; ссылка сброса возвращает на
`/reset-password`, где `updateUser` задаёт новый пароль (PRD §23).
Запись считается успешной после ответа PostgREST: до этого кнопка показывает «Сохранение…»,
а при ошибке форма или диалог остаются открытыми с введёнными значениями и возможностью
повторить. Сессия хранится в `localStorage` (согласованное исключение, PRD §21.4); service role
key — только у локального скрипта миграции; production-сервер, деплой и ветки Supabase не
настраиваются.

Демо-версия ветки публикуется на GitHub Pages — https://movi-sketch.github.io/my-tasks/
(PRD §24). Сборка идёт с `VITE_BASE=/my-tasks/`, роутер получает `basename` из `BASE_URL`,
копия `index.html` в `dist/404.html` отдаёт SPA при прямом заходе, а ссылка сброса строится от
`window.location.origin + BASE_URL`. Деплой — `.github/workflows/ci.yml` (job `deploy` после
успешных `test` и `e2e`).
