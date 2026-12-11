import { ApiError } from './lib/errors'
import { migrateGamification, normalizeGamification, type Gamification } from './gamification'
import { seedTasks } from './seed'
import type { Priority, Task } from './types'

/**
 * Демо-режим: имитация входа по email и паролю без сервера.
 *
 * Это НЕ аутентификация и НЕ защита данных: учётные записи и пароли лежат
 * в sessionStorage открытым текстом. Данные вымышлены и живут до закрытия вкладки.
 * Реальные аккаунты, задачи и SQLite демо не трогает.
 */

export const DEMO_ENABLED = true
export const DEMO_EMAIL = 'demo@example.com'
export const DEMO_PASSWORD = 'paper1234'

const USERS_KEY = 'todo.mock.users'
const SESSION_KEY = 'todo.mock.session'
const TASKS_KEY = 'todo.mock.tasks'
const GAME_KEY = 'todo.mock.gamification'
const PRIORITIES: Priority[] = ['low', 'normal', 'high']

export interface DemoUser {
  id: string
  email: string
}

interface DemoAccount extends DemoUser {
  password: string
}

function getStorage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

function requireStorage(): Storage {
  const store = getStorage()
  if (!store) {
    throw new ApiError('Браузер не разрешает sessionStorage — демо-режим недоступен', 400)
  }
  return store
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase()
}

function isEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function validateCredentials(email: string, password: string): void {
  if (!isEmail(email)) throw new ApiError('Введите корректный email', 400)
  if (password.length < 8 || password.length > 128) {
    throw new ApiError('Пароль должен быть от 8 до 128 символов', 400)
  }
}

function isAccount(value: unknown): value is DemoAccount {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    typeof record.email === 'string' &&
    typeof record.password === 'string'
  )
}

function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    typeof record.title === 'string' &&
    typeof record.description === 'string' &&
    typeof record.priority === 'string' &&
    PRIORITIES.includes(record.priority as Priority) &&
    (record.dueDate === null || typeof record.dueDate === 'string') &&
    typeof record.done === 'boolean' &&
    typeof record.createdAt === 'string' &&
    (record.completedAt === null || typeof record.completedAt === 'string')
  )
}

function seedAccounts(): DemoAccount[] {
  return [{ id: 'mock-demo', email: DEMO_EMAIL, password: DEMO_PASSWORD }]
}

/** Фиктивные учётные записи; при первом обращении создаётся demo@example.com. */
function readAccounts(store: Storage): DemoAccount[] {
  const raw = store.getItem(USERS_KEY)
  if (!raw) return seedAccounts()
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return seedAccounts()
    const accounts = parsed.filter(isAccount)
    return accounts.length > 0 ? accounts : seedAccounts()
  } catch {
    return seedAccounts()
  }
}

function writeAccounts(store: Storage, accounts: DemoAccount[]): void {
  store.setItem(USERS_KEY, JSON.stringify(accounts))
}

function sessionUser(account: DemoAccount): DemoUser {
  return { id: account.id, email: account.email }
}

/** Демо-сессия текущей вкладки; null, если её нет или хранилище недоступно. */
export function readDemoSession(): DemoUser | null {
  const store = getStorage()
  if (!store) return null
  const raw = store.getItem(SESSION_KEY)
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const record = parsed as Record<string, unknown>
    if (typeof record.id !== 'string' || typeof record.email !== 'string') return null
    return { id: record.id, email: record.email }
  } catch {
    return null
  }
}

/** Вход в демо. Бросает ApiError(401) при неверной паре и ApiError(400) при невалидных данных. */
export function demoLogin(email: string, password: string): DemoUser {
  const store = requireStorage()
  const normalized = normalizeEmail(email)
  validateCredentials(normalized, password)

  const accounts = readAccounts(store)
  writeAccounts(store, accounts)
  const account = accounts.find(
    (item) => item.email === normalized && item.password === password,
  )
  if (!account) throw new ApiError('Неверный email или пароль', 401)

  const user = sessionUser(account)
  store.setItem(SESSION_KEY, JSON.stringify(user))
  return user
}

/** Регистрация в демо. Бросает ApiError(409), если email уже занят. */
export function demoRegister(email: string, password: string): DemoUser {
  const store = requireStorage()
  const normalized = normalizeEmail(email)
  validateCredentials(normalized, password)

  const accounts = readAccounts(store)
  if (accounts.some((item) => item.email === normalized)) {
    throw new ApiError('Пользователь с таким email уже зарегистрирован', 409)
  }

  const account: DemoAccount = {
    id: `mock-${crypto.randomUUID()}`,
    email: normalized,
    password,
  }
  writeAccounts(store, [...accounts, account])

  const user = sessionUser(account)
  store.setItem(SESSION_KEY, JSON.stringify(user))
  return user
}

export interface DemoState {
  tasks: Task[]
  gamification: Gamification
}

/** Демо-задачи и геймификация вкладки; null, если их нет или они повреждены. */
export function readDemoState(): DemoState | null {
  const store = getStorage()
  if (!store) return null
  const rawTasks = store.getItem(TASKS_KEY)
  const rawGame = store.getItem(GAME_KEY)
  if (!rawTasks || !rawGame) return null
  try {
    const tasks: unknown = JSON.parse(rawTasks)
    if (!Array.isArray(tasks) || !tasks.every(isTask)) return null
    const game = normalizeGamification(JSON.parse(rawGame))
    if (!game) return null
    return { tasks, gamification: game }
  } catch {
    return null
  }
}

export function writeDemoState(tasks: Task[], gamification: Gamification): void {
  const store = getStorage()
  if (!store) return
  try {
    store.setItem(TASKS_KEY, JSON.stringify(tasks))
    store.setItem(GAME_KEY, JSON.stringify(gamification))
  } catch {
    // Если хранилище переполнено, демо продолжает работать в памяти до перезагрузки.
  }
}

/** Стартовый вымышленный набор для демо: те же 6 задач, что и у нового аккаунта. */
export function createDemoState(): DemoState {
  const tasks = seedTasks()
  const gamification = migrateGamification(tasks)
  return { tasks, gamification }
}

/** Убирает все демо-ключи: сессию, аккаунты, задачи и геймификацию. */
export function clearDemo(): void {
  const store = getStorage()
  if (!store) return
  try {
    store.removeItem(SESSION_KEY)
    store.removeItem(USERS_KEY)
    store.removeItem(TASKS_KEY)
    store.removeItem(GAME_KEY)
  } catch {
    // Ничего не ломаем: демо-ключи могли быть уже удалены.
  }
}
