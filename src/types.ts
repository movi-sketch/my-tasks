export type Priority = 'low' | 'normal' | 'high'

export interface AuthUser {
  id: string
  email: string
}

export interface Task {
  id: string
  title: string
  description: string
  priority: Priority
  dueDate: string | null
  done: boolean
  createdAt: string
  completedAt: string | null
}

export type Filter = 'all' | 'active' | 'done'

export type SortMode = 'urgent' | 'newest'

export const PRIORITY_LABELS: Record<Priority, string> = {
  high: 'Высокий',
  normal: 'Обычный',
  low: 'Низкий',
}

export const PRIORITIES: Priority[] = ['high', 'normal', 'low']
