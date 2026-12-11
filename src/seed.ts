import type { Task } from './types'

/** YYYY-MM-DD для даты, сдвинутой на offsetDays от сегодняшнего дня. */
function dateOffset(offsetDays: number): string {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + offsetDays)
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

/** ISO-время создания, сдвинутое в прошлое на diffMinutes минут. */
function createdBefore(diffMinutes: number): string {
  return new Date(Date.now() - diffMinutes * 60_000).toISOString()
}

/**
 * Стартовый набор задач для первого запуска.
 * Даты считаются от текущего дня, поэтому в демо всегда есть
 * просроченная задача, задача на сегодня и задачи на будущее.
 */
export function seedTasks(): Task[] {
  const tasks: Omit<Task, 'completedAt'>[] = [
    {
      id: 'demo-report',
      title: 'Сдать отчёт за квартал',
      description: 'Свести цифры по проектам и отправить руководителю.',
      priority: 'high',
      dueDate: dateOffset(-1),
      done: false,
      createdAt: createdBefore(600),
    },
    {
      id: 'demo-dentist',
      title: 'Записаться к стоматологу',
      description: '',
      priority: 'normal',
      dueDate: dateOffset(2),
      done: false,
      createdAt: createdBefore(480),
    },
    {
      id: 'demo-groceries',
      title: 'Купить продукты на неделю',
      description: 'Молоко, хлеб, овощи, кофе.',
      priority: 'low',
      dueDate: dateOffset(0),
      done: false,
      createdAt: createdBefore(360),
    },
    {
      id: 'demo-lecture',
      title: 'Прочитать главу 3 по курсу',
      description: '',
      priority: 'normal',
      dueDate: dateOffset(5),
      done: false,
      createdAt: createdBefore(240),
    },
    {
      id: 'demo-internet',
      title: 'Оплатить интернет',
      description: '',
      priority: 'normal',
      dueDate: dateOffset(-3),
      done: true,
      createdAt: createdBefore(1800),
    },
    {
      id: 'demo-presentation',
      title: 'Подготовить презентацию для созвона',
      description: 'Слайды: итоги, планы, риски.',
      priority: 'high',
      dueDate: dateOffset(1),
      done: true,
      createdAt: createdBefore(1500),
    },
  ]

  return tasks.map((task) => ({
    ...task,
    completedAt: task.done ? new Date().toISOString() : null,
  }))
}
