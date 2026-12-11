import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  fetchState,
  insertTasks,
  setOnboarded,
  upsertGamification,
} from '../../src/lib/supabaseData.ts'
import type { Task } from '../../src/types.ts'

interface Call {
  method: string
  args: unknown[]
}

function stateClient(
  tasks: unknown[] | null,
  game: unknown,
  errors: { tasks?: { message: string } | null; game?: { message: string } | null } = {},
) {
  const client = {
    from(table: string) {
      if (table === 'tasks') {
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: tasks, error: errors.tasks ?? null }),
            }),
          }),
        }
      }
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: game, error: errors.game ?? null }),
          }),
        }),
      }
    },
  } as unknown as SupabaseClient
  return client
}

function taskRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'task-1',
    user_id: 'user-1',
    title: 'Задача',
    description: 'Описание',
    priority: 'high',
    due_date: null,
    done: true,
    created_at: '2026-12-11T10:00:00.000Z',
    completed_at: null,
    ...overrides,
  }
}

function gameRow(overrides: Record<string, unknown> = {}) {
  return {
    user_id: 'user-1',
    xp: 10,
    awarded: null,
    streak: 2,
    last_active_date: '2026-12-11',
    onboarded: true,
    ...overrides,
  }
}

describe('fetchState', () => {
  it('преобразует строки БД в Task и Gamification', async () => {
    const state = await fetchState(stateClient([taskRow()], gameRow()), 'user-1')

    assert.deepEqual(state.tasks, [
      {
        id: 'task-1',
        title: 'Задача',
        description: 'Описание',
        priority: 'high',
        dueDate: null,
        done: true,
        createdAt: '2026-12-11T10:00:00.000Z',
        completedAt: null,
      },
    ])
    assert.deepEqual(state.gamification, {
      xp: 10,
      awarded: {},
      streak: 2,
      lastActiveDate: '2026-12-11',
    })
    assert.equal(state.onboarded, true)
  })

  it('без строки геймификации возвращает null и onboarded=false', async () => {
    const state = await fetchState(stateClient([], null), 'user-1')

    assert.equal(state.gamification, null)
    assert.equal(state.onboarded, false)
  })

  it('прокидывает ошибку загрузки задач', async () => {
    await assert.rejects(
      fetchState(stateClient(null, null, { tasks: { message: 'boom' } }), 'user-1'),
      /Не удалось загрузить задачи: boom/,
    )
  })

  it('прокидывает ошибку загрузки геймификации', async () => {
    await assert.rejects(
      fetchState(stateClient([], null, { game: { message: 'boom' } }), 'user-1'),
      /Не удалось загрузить геймификацию: boom/,
    )
  })
})

function insertClient(error: { message: string } | null = null) {
  const calls: Call[] = []
  const client = {
    from: (table: string) => ({
      upsert: async (rows: unknown, options: unknown) => {
        calls.push({ method: 'upsert', args: [table, rows, options] })
        return { error }
      },
    }),
  } as unknown as SupabaseClient
  return { client, calls }
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    title: 'Задача',
    description: '',
    priority: 'normal',
    dueDate: '2026-12-20',
    done: false,
    createdAt: '2026-12-11T10:00:00.000Z',
    completedAt: null,
    ...overrides,
  }
}

describe('insertTasks', () => {
  it('передаёт user_id, поля задачи и опции upsert', async () => {
    const { client, calls } = insertClient()

    await insertTasks(client, 'user-1', [makeTask()])

    assert.equal(calls.length, 1)
    const [table, rows, options] = calls[0].args as [string, Array<Record<string, unknown>>, Record<string, unknown>]
    assert.equal(table, 'tasks')
    assert.deepEqual(rows[0], {
      id: 'task-1',
      user_id: 'user-1',
      title: 'Задача',
      description: '',
      priority: 'normal',
      due_date: '2026-12-20',
      done: false,
      created_at: '2026-12-11T10:00:00.000Z',
      completed_at: null,
    })
    assert.deepEqual(options, { onConflict: 'user_id,id', ignoreDuplicates: true })
  })

  it('пустой список не ходит в сеть', async () => {
    const { client, calls } = insertClient()

    await insertTasks(client, 'user-1', [])

    assert.equal(calls.length, 0)
  })

  it('прокидывает ошибку сохранения', async () => {
    const { client } = insertClient({ message: 'boom' })

    await assert.rejects(insertTasks(client, 'user-1', [makeTask()]), /Не удалось сохранить задачи: boom/)
  })
})

function gameClient(error: { message: string } | null = null) {
  const calls: Call[] = []
  const client = {
    from: (table: string) => ({
      upsert: async (row: unknown, options: unknown) => {
        calls.push({ method: 'upsert', args: [table, row, options] })
        return { error }
      },
    }),
  } as unknown as SupabaseClient
  return { client, calls }
}

describe('upsertGamification', () => {
  it('передаёт XP, awarded, серию и дату', async () => {
    const { client, calls } = gameClient()

    await upsertGamification(client, 'user-1', {
      xp: 30,
      awarded: { 'task-1': 10 },
      streak: 2,
      lastActiveDate: '2026-12-11',
    })

    const [table, row, options] = calls[0].args as [string, Record<string, unknown>, Record<string, unknown>]
    assert.equal(table, 'gamification')
    assert.deepEqual(row, {
      user_id: 'user-1',
      xp: 30,
      awarded: { 'task-1': 10 },
      streak: 2,
      last_active_date: '2026-12-11',
    })
    assert.deepEqual(options, { onConflict: 'user_id' })
  })

  it('добавляет onboarded только когда он передан', async () => {
    const withFlag = gameClient()
    await upsertGamification(
      withFlag.client,
      'user-1',
      { xp: 0, awarded: {}, streak: 0, lastActiveDate: null },
      false,
    )
    const rowWithFlag = withFlag.calls[0].args[1] as Record<string, unknown>
    assert.equal(rowWithFlag.onboarded, false)

    const withoutFlag = gameClient()
    await upsertGamification(withoutFlag.client, 'user-1', {
      xp: 0,
      awarded: {},
      streak: 0,
      lastActiveDate: null,
    })
    const rowWithoutFlag = withoutFlag.calls[0].args[1] as Record<string, unknown>
    assert.equal('onboarded' in rowWithoutFlag, false)
  })

  it('прокидывает ошибку сохранения', async () => {
    const { client } = gameClient({ message: 'boom' })

    await assert.rejects(
      upsertGamification(client, 'user-1', { xp: 0, awarded: {}, streak: 0, lastActiveDate: null }),
      /Не удалось сохранить геймификацию: boom/,
    )
  })
})

describe('setOnboarded', () => {
  it('обновляет onboarded по user_id', async () => {
    const calls: Call[] = []
    const client = {
      from: (table: string) => ({
        update: (row: unknown) => {
          calls.push({ method: 'update', args: [table, row] })
          return {
            eq: async (column: string, value: unknown) => {
              calls.push({ method: 'eq', args: [column, value] })
              return { error: null }
            },
          }
        },
      }),
    } as unknown as SupabaseClient

    await setOnboarded(client, 'user-1')

    assert.deepEqual(calls[0].args, ['gamification', { onboarded: true }])
    assert.deepEqual(calls[1].args, ['user_id', 'user-1'])
  })
})
