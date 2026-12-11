import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { SupabaseClient } from '@supabase/supabase-js'
import { deleteTaskRow, updateTaskRow } from '../../src/lib/supabaseData.ts'

interface FakeResult {
  data?: unknown[] | null
  error?: { message?: string } | null
}

interface Call {
  method: string
  args: unknown[]
}

/**
 * Мини-двойник PostgREST-клиента: сохраняет цепочку вызовов и возвращает
 * заранее заданный результат. Нужен, чтобы проверить фильтр user_id и
 * поведение при 0 обновлённых строк.
 */
function fakeClient(result: FakeResult) {
  const calls: Call[] = []
  const builder: Record<string, unknown> = {}

  builder.update = (row: unknown) => {
    calls.push({ method: 'update', args: [row] })
    return builder
  }
  builder.delete = () => {
    calls.push({ method: 'delete', args: [] })
    return builder
  }
  builder.eq = (column: string, value: unknown) => {
    calls.push({ method: 'eq', args: [column, value] })
    return builder
  }
  builder.select = async (columns: string) => {
    calls.push({ method: 'select', args: [columns] })
    return result
  }
  // delete() в supabase-js сам является thenable.
  builder.then = (resolve: (value: unknown) => void) => resolve(result)

  const client = {
    from: (table: string) => {
      calls.push({ method: 'from', args: [table] })
      return builder
    },
  } as unknown as SupabaseClient

  return { client, calls }
}

function eqCalls(calls: Call[]): unknown[][] {
  return calls.filter((call) => call.method === 'eq').map((call) => call.args)
}

describe('updateTaskRow', () => {
  it('обновляет строку с фильтром по user_id и id', async () => {
    const { client, calls } = fakeClient({ data: [{ id: 'task-1' }], error: null })

    await updateTaskRow(client, 'user-1', 'task-1', { title: 'Новое название' })

    assert.deepEqual(eqCalls(calls), [
      ['user_id', 'user-1'],
      ['id', 'task-1'],
    ])
    assert.ok(calls.some((call) => call.method === 'select'))
  })

  it('падает, если сервер обновил 0 строк (задачу удалили в другой вкладке)', async () => {
    const { client } = fakeClient({ data: [], error: null })

    await assert.rejects(
      updateTaskRow(client, 'user-1', 'task-1', { title: 'Новое' }),
      /Задача не найдена: возможно, её удалили/,
    )
  })

  it('прокидывает ошибку PostgREST', async () => {
    const { client } = fakeClient({ data: null, error: { message: 'boom' } })

    await assert.rejects(
      updateTaskRow(client, 'user-1', 'task-1', { title: 'Новое' }),
      /Не удалось обновить задачу: boom/,
    )
  })

  it('при пустом патче не ходит в сеть', async () => {
    const { client, calls } = fakeClient({ data: [{ id: 'task-1' }], error: null })

    await updateTaskRow(client, 'user-1', 'task-1', {})

    assert.equal(calls.length, 0)
  })
})

describe('deleteTaskRow', () => {
  it('удаляет с фильтром по user_id и id', async () => {
    const { client, calls } = fakeClient({ error: null })

    await deleteTaskRow(client, 'user-1', 'task-1')

    assert.deepEqual(eqCalls(calls), [
      ['user_id', 'user-1'],
      ['id', 'task-1'],
    ])
  })

  it('прокидывает ошибку PostgREST', async () => {
    const { client } = fakeClient({ error: { message: 'boom' } })

    await assert.rejects(deleteTaskRow(client, 'user-1', 'task-1'), /Не удалось удалить задачу: boom/)
  })
})
