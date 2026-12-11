import type { SortMode, Task } from '../types'

/** Срочные — по возрастанию срока; задачи без срока в конце, выполненные — после активных. */
export function byUrgency(a: Task, b: Task): number {
  if (a.done !== b.done) return a.done ? 1 : -1
  if (a.dueDate && b.dueDate) {
    const byDate = a.dueDate.localeCompare(b.dueDate)
    if (byDate !== 0) return byDate
  } else if (a.dueDate) {
    return -1
  } else if (b.dueDate) {
    return 1
  }
  return b.createdAt.localeCompare(a.createdAt)
}

export function sortTasks(tasks: Task[], mode: SortMode): Task[] {
  const sorted = [...tasks]
  sorted.sort(mode === 'urgent' ? byUrgency : (a, b) => b.createdAt.localeCompare(a.createdAt))
  return sorted
}
