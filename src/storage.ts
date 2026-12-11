import { migrateGamification, normalizeGamification, type Gamification } from './gamification'
import { seedTasks } from './seed'
import type { Priority, Task } from './types'

const STORAGE_KEY = 'todo.v1.tasks'
const BROKEN_KEY = 'todo.v1.tasks.broken'
const GAMIFICATION_KEY = 'todo.v1.gamification'
const LOCAL_TASKS_BACKUP_KEY = 'todo.v1.tasks.local-backup'
const LOCAL_GAME_BACKUP_KEY = 'todo.v1.gamification.local-backup'
const PRIORITY_VALUES: Priority[] = ['low', 'normal', 'high']

/**
 * Что пошло не так с хранилищем — показывается пользователю баннером,
 * чтобы данные не пропадали «молча».
 */
export type StorageIssue = 'unavailable' | 'corrupted' | 'partial' | 'write-failed' | 'not-configured'

export interface LoadResult {
  tasks: Task[]
  issue: StorageIssue | null
  seeded: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseTask(value: unknown): Task | null {
  if (!isRecord(value)) return null
  const { id, title, description, priority, dueDate, done, createdAt, completedAt } = value
  if (typeof id !== 'string' || typeof title !== 'string' || title.trim() === '') return null
  if (typeof priority !== 'string' || !PRIORITY_VALUES.includes(priority as Priority)) return null

  const safeCreatedAt = typeof createdAt === 'string' ? createdAt : new Date().toISOString()
  const isDone = done === true
  const safeCompletedAt = isDone
    ? typeof completedAt === 'string' && completedAt !== ''
      ? completedAt
      : safeCreatedAt
    : null

  return {
    id,
    title,
    description: typeof description === 'string' ? description : '',
    priority: priority as Priority,
    dueDate: typeof dueDate === 'string' && dueDate !== '' ? dueDate : null,
    done: isDone,
    createdAt: safeCreatedAt,
    completedAt: safeCompletedAt,
  }
}

/** Сохраняет повреждённую строку отдельно, чтобы её можно было восстановить вручную. */
function backupBrokenValue(raw: string): void {
  try {
    window.localStorage.setItem(BROKEN_KEY, raw)
  } catch {
    // Бэкап не критичен: не мешаем приложению продолжить работу.
  }
}

function seedWith(issue: StorageIssue | null): LoadResult {
  const seeded = seedTasks()
  saveTasks(seeded)
  return { tasks: seeded, issue, seeded: true }
}

export function loadTasks(): LoadResult {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    // Хранилище недоступно (приватный режим, политика браузера).
    return { tasks: seedTasks(), issue: 'unavailable', seeded: true }
  }

  if (raw === null) return seedWith(null)

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    backupBrokenValue(raw)
    return seedWith('corrupted')
  }

  if (!Array.isArray(parsed)) {
    backupBrokenValue(raw)
    return seedWith('corrupted')
  }

  const tasks: Task[] = []
  let changed = false
  for (const item of parsed) {
    const task = parseTask(item)
    if (task) {
      const rawCompletedAt = isRecord(item) && typeof item.completedAt === 'string' ? item.completedAt : null
      if (task.completedAt !== rawCompletedAt) changed = true
      tasks.push(task)
    }
  }

  if (tasks.length !== parsed.length) {
    saveTasks(tasks)
    return { tasks, issue: 'partial', seeded: false }
  }

  if (changed) saveTasks(tasks)

  return { tasks, issue: null, seeded: false }
}

/** Сохраняет задачи. Возвращает false, если запись не удалась. */
export function saveTasks(tasks: Task[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
    return true
  } catch {
    return false
  }
}

/**
 * Читает геймификацию. Если ключа нет или он битый — собирает прогресс из задач
 * и сохраняет его. reset используется, когда задачи были пересеяны.
 */
export function loadGamification(tasks: Task[], reset = false): Gamification {
  if (!reset) {
    let raw: string | null = null
    try {
      raw = window.localStorage.getItem(GAMIFICATION_KEY)
    } catch {
      return migrateGamification(tasks)
    }

    if (raw !== null) {
      try {
        const normalized = normalizeGamification(JSON.parse(raw))
        if (normalized) return normalized
      } catch {
        // Битый JSON — пересобираем ниже.
      }
    }
  }

  const migrated = migrateGamification(tasks)
  saveGamification(migrated)
  return migrated
}

/** Сохраняет геймификацию. Возвращает false, если запись не удалась. */
export function saveGamification(game: Gamification): boolean {
  try {
    window.localStorage.setItem(GAMIFICATION_KEY, JSON.stringify(game))
    return true
  } catch {
    return false
  }
}

let cachedResult: LoadResult | null = null

/**
 * Чтение с побочными эффектами (первичный сев демо-данных, бэкап повреждённой копии).
 * В StrictMode React вызывает инициализатор дважды, поэтому результат кэшируется:
 * иначе второй вызов прочитал бы уже перезаписанные данные и предупреждение потерялось бы.
 */
export function loadTasksOnce(): LoadResult {
  if (cachedResult === null) cachedResult = loadTasks()
  return cachedResult
}

export interface LocalSnapshot {
  tasks: Task[]
  gamification: Gamification | null
}

/**
 * Читает старые локальные данные без пересева и без записи.
 * Нужен для одноразового импорта в аккаунт после регистрации.
 */
export function readLocalSnapshot(): LocalSnapshot | null {
  try {
    const rawTasks = window.localStorage.getItem(STORAGE_KEY)
    if (!rawTasks) return null
    const parsed = JSON.parse(rawTasks)
    if (!Array.isArray(parsed)) return null
    const tasks = parsed.map((item) => parseTask(item)).filter((task): task is Task => Boolean(task))
    if (tasks.length === 0) return null

    let gamification: Gamification | null = null
    const rawGame = window.localStorage.getItem(GAMIFICATION_KEY)
    if (rawGame) {
      try {
        gamification = normalizeGamification(JSON.parse(rawGame))
      } catch {
        gamification = null
      }
    }

    return { tasks, gamification }
  } catch {
    return null
  }
}

/** Копирует старые локальные данные перед импортом в аккаунт. */
export function backupLocalSnapshot(): void {
  try {
    const tasks = window.localStorage.getItem(STORAGE_KEY)
    if (tasks !== null) window.localStorage.setItem(LOCAL_TASKS_BACKUP_KEY, tasks)
    const game = window.localStorage.getItem(GAMIFICATION_KEY)
    if (game !== null) window.localStorage.setItem(LOCAL_GAME_BACKUP_KEY, game)
  } catch {
    // Резервная копия не критична для продолжения.
  }
}

/** Убирает активные локальные ключи после успешного импорта. */
export function clearLocalSnapshot(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
    window.localStorage.removeItem(GAMIFICATION_KEY)
  } catch {
    // Если хранилище недоступно, импорт уже завершён; ничего не ломаем.
  }
}
