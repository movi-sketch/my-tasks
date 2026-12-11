/** Сегодняшняя дата в формате YYYY-MM-DD (локальный день, без сдвигов часового пояса). */
export function todayIso(): string {
  const d = new Date()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

/** YYYY-MM-DD -> ДД.ММ.ГГГГ. Разбираем строку вручную, чтобы избежать сдвига из-за UTC. */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-')
  if (!year || !month || !day) return iso
  return `${day}.${month}.${year}`
}

/** ISO-время -> ДД.ММ.ГГГГ по локальному дню. Не использует UTC-срез. */
export function formatIsoDateLocal(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return formatDate(`${date.getFullYear()}-${month}-${day}`)
}

/** Просрочена ли задача: дата уже прошла и задача не выполнена. */
export function isOverdue(dueDate: string, done: boolean): boolean {
  return !done && dueDate < todayIso()
}
