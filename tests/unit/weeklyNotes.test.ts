import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { SupabaseClient } from '@supabase/supabase-js'
import { fetchWeeklyNote, saveWeeklyNote } from '../../src/lib/weeklyNotes.ts'

interface Call {
  method: string
  args: unknown[]
}

function fakeClient(result: { data?: unknown; error?: { message: string } | null }) {
  const calls: Call[] = []
  const builder: Record<string, unknown> = {}

  builder.select = (columns: string) => {
    calls.push({ method: 'select', args: [columns] })
    return builder
  }
  builder.eq = (column: string, value: unknown) => {
    calls.push({ method: 'eq', args: [column, value] })
    return builder
  }
  builder.maybeSingle = async () => {
    calls.push({ method: 'maybeSingle', args: [] })
    return result
  }
  builder.upsert = (row: unknown, options: unknown) => {
    calls.push({ method: 'upsert', args: [row, options] })
    return builder
  }
  builder.single = async () => {
    calls.push({ method: 'single', args: [] })
    return result
  }

  const client = {
    from: (table: string) => {
      calls.push({ method: 'from', args: [table] })
      return builder
    },
  } as unknown as SupabaseClient

  return { client, calls }
}

describe('fetchWeeklyNote', () => {
  it('возвращает заметку и маппит поля', async () => {
    const { client, calls } = fakeClient({
      data: {
        week_start: '2026-12-07',
        content: { type: 'doc', content: [] },
        updated_at: '2026-12-11T10:00:00.000Z',
      },
      error: null,
    })

    const note = await fetchWeeklyNote(client, 'user-1', '2026-12-07')

    assert.deepEqual(note, {
      weekStart: '2026-12-07',
      content: { type: 'doc', content: [] },
      updatedAt: '2026-12-11T10:00:00.000Z',
    })
    assert.equal(calls.some((call) => call.method === 'eq' && call.args[0] === 'user_id'), true)
    assert.equal(calls.some((call) => call.method === 'eq' && call.args[0] === 'week_start'), true)
  })

  it('возвращает null, если заметки нет', async () => {
    const { client } = fakeClient({ data: null, error: null })

    assert.equal(await fetchWeeklyNote(client, 'user-1', '2026-12-07'), null)
  })

  it('прокидывает ошибку загрузки', async () => {
    const { client } = fakeClient({ data: null, error: { message: 'boom' } })

    await assert.rejects(
      fetchWeeklyNote(client, 'user-1', '2026-12-07'),
      /Не удалось загрузить заметку: boom/,
    )
  })
})

describe('saveWeeklyNote', () => {
  it('делает upsert с ключом user_id + week_start и возвращает updated_at', async () => {
    const updatedAt = '2026-12-11T11:00:00.000Z'
    const { client, calls } = fakeClient({ data: { updated_at: updatedAt }, error: null })
    const content = { type: 'doc', content: [] }

    const result = await saveWeeklyNote(client, 'user-1', '2026-12-07', content)

    assert.equal(result, updatedAt)
    const upsert = calls.find((call) => call.method === 'upsert')
    assert.deepEqual(upsert?.args[1], { onConflict: 'user_id,week_start' })
    const row = upsert?.args[0] as {
      user_id: string
      week_start: string
      content: unknown
      updated_at: string
    }
    assert.equal(row.user_id, 'user-1')
    assert.equal(row.week_start, '2026-12-07')
    assert.deepEqual(row.content, content)
    assert.ok(/^\d{4}-\d{2}-\d{2}T/.test(row.updated_at))
  })

  it('прокидывает ошибку сохранения', async () => {
    const { client } = fakeClient({ data: null, error: { message: 'boom' } })

    await assert.rejects(
      saveWeeklyNote(client, 'user-1', '2026-12-07', { type: 'doc', content: [] }),
      /Не удалось сохранить заметку: boom/,
    )
  })
})
