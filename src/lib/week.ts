/** Работа с неделями заметок: неделя начинается в понедельник (локальная дата). */

const MONTH = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })

function monthName(date: Date): string {
  return MONTH.formatToParts(date).find((part) => part.type === 'month')?.value ?? ''
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day, 12, 0, 0, 0)
}

/** Понедельник недели, в которую попадает дата. */
export function startOfWeek(date: Date = new Date()): string {
  const current = new Date(date)
  current.setHours(12, 0, 0, 0)
  const offset = (current.getDay() + 6) % 7
  current.setDate(current.getDate() - offset)
  return dateKey(current)
}

export function addWeeks(weekStart: string, delta: number): string {
  const date = parseDateKey(weekStart)
  date.setDate(date.getDate() + delta * 7)
  return dateKey(date)
}

export function weekEnd(weekStart: string): string {
  const date = parseDateKey(weekStart)
  date.setDate(date.getDate() + 6)
  return dateKey(date)
}

export function isCurrentWeek(weekStart: string): boolean {
  return weekStart === startOfWeek()
}

/** «8–14 декабря 2026», «29 декабря 2026 — 4 января 2027». */
export function weekLabel(weekStart: string): string {
  const start = parseDateKey(weekStart)
  const end = parseDateKey(addWeeks(weekStart, 1))
  end.setDate(end.getDate() - 1)

  const startMonth = monthName(start)
  const endMonth = monthName(end)

  if (start.getFullYear() !== end.getFullYear()) {
    return `${start.getDate()} ${startMonth} ${start.getFullYear()} — ${end.getDate()} ${endMonth} ${end.getFullYear()}`
  }

  if (start.getMonth() !== end.getMonth()) {
    return `${start.getDate()} ${startMonth} — ${end.getDate()} ${endMonth} ${end.getFullYear()}`
  }

  return `${start.getDate()}–${end.getDate()} ${endMonth} ${end.getFullYear()}`
}
