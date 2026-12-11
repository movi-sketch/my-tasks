import { todayIso } from './format'
import type { Priority, Task } from './types'

export interface Gamification {
  xp: number
  awarded: Record<string, number>
  streak: number
  lastActiveDate: string | null
}

export interface LevelInfo {
  level: number
  xpIntoLevel: number
  xpForNext: number
}

export interface DailyProgress {
  percent: number
  doneToday: number
  active: number
  totalToday: number
  caption: string
}

export interface CompletionResult {
  game: Gamification
  xpGained: number
  levelUp: number | null
}

export const POINTS_BY_PRIORITY: Record<Priority, number> = {
  low: 5,
  normal: 10,
  high: 20,
}

export const LEVEL_XP = 100

export function emptyGamification(): Gamification {
  return { xp: 0, awarded: {}, streak: 0, lastActiveDate: null }
}

/** Локальная дата (YYYY-MM-DD) из ISO-времени, без UTC-сдвига. */
export function localDateKey(iso: string | null | undefined): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function todayKey(): string {
  return todayIso()
}

/** Сдвиг локальной даты на days дней; from — YYYY-MM-DD. */
export function dateKeyOffset(days: number, from = todayKey()): string {
  const date = new Date(`${from}T12:00:00`)
  if (Number.isNaN(date.getTime())) return from
  date.setDate(date.getDate() + days)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function yesterdayKey(today = todayKey()): string {
  return dateKeyOffset(-1, today)
}

export function levelInfo(xp: number): LevelInfo {
  const safeXp = Number.isFinite(xp) && xp > 0 ? Math.floor(xp) : 0
  return {
    level: Math.floor(safeXp / LEVEL_XP) + 1,
    xpIntoLevel: safeXp % LEVEL_XP,
    xpForNext: LEVEL_XP,
  }
}

export function pointsFor(priority: Priority): number {
  return POINTS_BY_PRIORITY[priority]
}

/** Один раз собирает прогресс из уже выполненных задач. */
export function migrateGamification(tasks: Task[]): Gamification {
  const awarded: Record<string, number> = {}
  let xp = 0

  for (const task of tasks) {
    if (!task.done) continue
    const points = pointsFor(task.priority)
    awarded[task.id] = points
    xp += points
  }

  return { xp, awarded, streak: 0, lastActiveDate: null }
}

function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T12:00:00`)
  if (Number.isNaN(date.getTime())) return false
  return localDateKey(date.toISOString()) === value
}

export function normalizeGamification(value: unknown): Gamification | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>

  const xp = record.xp
  if (typeof xp !== 'number' || !Number.isFinite(xp) || xp < 0) return null

  const awardedRaw = record.awarded
  if (typeof awardedRaw !== 'object' || awardedRaw === null || Array.isArray(awardedRaw)) return null
  const awarded: Record<string, number> = {}
  for (const [taskId, rawPoints] of Object.entries(awardedRaw)) {
    if (typeof rawPoints !== 'number' || !Number.isFinite(rawPoints) || rawPoints < 0) return null
    awarded[taskId] = rawPoints
  }

  const streak = record.streak
  if (typeof streak !== 'number' || !Number.isInteger(streak) || streak < 0) return null

  const lastActiveDate = record.lastActiveDate
  if (lastActiveDate !== null) {
    if (typeof lastActiveDate !== 'string' || !isDateKey(lastActiveDate)) return null
  }

  return {
    xp: Math.floor(xp),
    awarded,
    streak,
    lastActiveDate: lastActiveDate as string | null,
  }
}

/**
 * Переход задачи в «выполнено». XP начисляется один раз на задачу,
 * серия обновляется только при первом закрытии дня.
 */
export function applyCompletion(game: Gamification, task: Task, today = todayKey()): CompletionResult {
  const alreadyAwarded = Object.prototype.hasOwnProperty.call(game.awarded, task.id)
  const xpGained = alreadyAwarded ? 0 : pointsFor(task.priority)
  const nextXp = game.xp + xpGained
  const oldLevel = levelInfo(game.xp).level
  const nextLevel = levelInfo(nextXp).level

  let streak = game.streak
  let lastActiveDate = game.lastActiveDate

  if (lastActiveDate !== today) {
    streak = lastActiveDate === yesterdayKey(today) ? game.streak + 1 : 1
    lastActiveDate = today
  }
  if (lastActiveDate === today && streak < 1) streak = 1

  return {
    game: {
      xp: nextXp,
      awarded: xpGained > 0 ? { ...game.awarded, [task.id]: xpGained } : game.awarded,
      streak,
      lastActiveDate,
    },
    xpGained,
    levelUp: nextLevel > oldLevel ? nextLevel : null,
  }
}

export function computeDailyProgress(tasks: Task[], today = todayKey()): DailyProgress {
  const doneToday = tasks.filter((task) => task.done && localDateKey(task.completedAt) === today).length
  const active = tasks.filter((task) => !task.done).length
  const totalToday = active + doneToday

  if (totalToday === 0) {
    const hasTasks = tasks.length > 0
    return {
      percent: hasTasks ? 100 : 0,
      doneToday,
      active,
      totalToday,
      caption: hasTasks ? 'Все задачи закрыты' : 'Пока нет задач',
    }
  }

  return {
    percent: Math.round((doneToday / totalToday) * 100),
    doneToday,
    active,
    totalToday,
    caption: `Сегодня · ${doneToday} из ${totalToday}`,
  }
}

export function displayStreak(game: Gamification, today = todayKey()): number {
  if (!game.lastActiveDate) return 0
  if (game.lastActiveDate === today || game.lastActiveDate === yesterdayKey(today)) {
    return game.streak
  }
  return 0
}

export function formatStreakDays(count: number): string {
  const abs = Math.abs(count)
  const tail = abs % 100
  const last = abs % 10
  if (tail >= 11 && tail <= 14) return `${count} дней`
  if (last === 1) return `${count} день`
  if (last >= 2 && last <= 4) return `${count} дня`
  return `${count} дней`
}
