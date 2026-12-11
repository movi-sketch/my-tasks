import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { byUrgency, sortTasks } from '../../src/lib/sort.ts'
import type { Task } from '../../src/types.ts'

function task(overrides: Partial<Task>): Task {
  return {
    id: 'id',
    title: 'Задача',
    description: '',
    priority: 'normal',
    dueDate: null,
    done: false,
    createdAt: '2026-12-11T10:00:00.000Z',
    completedAt: null,
    ...overrides,
  }
}

describe('sortTasks: сначала срочные', () => {
  it('активные идут раньше выполненных', () => {
    const active = task({ id: 'active', dueDate: '2026-12-20' })
    const done = task({ id: 'done', dueDate: '2026-12-01', done: true, completedAt: '2026-12-01T10:00:00.000Z' })

    assert.deepEqual(sortTasks([done, active], 'urgent').map((item) => item.id), ['active', 'done'])
  })

  it('срок по возрастанию, без срока — в конце', () => {
    const later = task({ id: 'later', dueDate: '2026-12-20' })
    const earlier = task({ id: 'earlier', dueDate: '2026-12-12' })
    const noDue = task({ id: 'no-due' })

    assert.deepEqual(
      sortTasks([noDue, later, earlier], 'urgent').map((item) => item.id),
      ['earlier', 'later', 'no-due'],
    )
  })

  it('при одинаковом сроке новые выше', () => {
    const older = task({ id: 'older', dueDate: '2026-12-12', createdAt: '2026-12-10T10:00:00.000Z' })
    const newer = task({ id: 'newer', dueDate: '2026-12-12', createdAt: '2026-12-11T10:00:00.000Z' })

    assert.deepEqual(sortTasks([older, newer], 'urgent').map((item) => item.id), ['newer', 'older'])
  })

  it('byUrgency можно использовать отдельно', () => {
    const a = task({ id: 'a', dueDate: '2026-12-12' })
    const b = task({ id: 'b', dueDate: '2026-12-13' })
    assert.ok(byUrgency(a, b) < 0)
  })
})

describe('sortTasks: сначала новые', () => {
  it('сортирует по createdAt по убыванию', () => {
    const old = task({ id: 'old', createdAt: '2026-12-01T10:00:00.000Z' })
    const fresh = task({ id: 'fresh', createdAt: '2026-12-11T10:00:00.000Z' })

    assert.deepEqual(sortTasks([old, fresh], 'newest').map((item) => item.id), ['fresh', 'old'])
  })
})

describe('sortTasks: прочее', () => {
  it('не мутирует исходный массив', () => {
    const items = [task({ id: 'b', createdAt: '2026-12-10T10:00:00.000Z' }), task({ id: 'a', createdAt: '2026-12-11T10:00:00.000Z' })]
    const snapshot = items.map((item) => item.id)

    sortTasks(items, 'newest')

    assert.deepEqual(items.map((item) => item.id), snapshot)
  })

  it('пустой список возвращает пустой список', () => {
    assert.deepEqual(sortTasks([], 'urgent'), [])
  })
})
