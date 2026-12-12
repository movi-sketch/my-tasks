import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { startOfWeek } from '../../src/lib/week.ts'

interface Credentials {
  email: string
  password: string
}

interface Session {
  token: string
  uid: string
}

function readLocalEnv(): Record<string, string> {
  const text = readFileSync(new URL('../../.env.local', import.meta.url), 'utf8')
  const values: Record<string, string> = {}
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith('#') || !line.includes('=')) continue
    const index = line.indexOf('=')
    values[line.slice(0, index).trim()] = line.slice(index + 1).trim()
  }
  return values
}

const localEnv = readLocalEnv()

function testAccount(emailKey: string, passwordKey: string): Credentials {
  return {
    email: process.env[emailKey] ?? localEnv[emailKey] ?? '',
    password: process.env[passwordKey] ?? localEnv[passwordKey] ?? '',
  }
}

const A = testAccount('E2E_TEST_EMAIL_A', 'E2E_TEST_PASSWORD_A')
const B = testAccount('E2E_TEST_EMAIL_B', 'E2E_TEST_PASSWORD_B')

function readEnv(): { url: string; key: string } {
  const url = localEnv.VITE_SUPABASE_URL
  const key = localEnv.VITE_SUPABASE_PUBLISHABLE_KEY || localEnv.VITE_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('В .env.local нет VITE_SUPABASE_URL и publishable key')
  return { url, key }
}

const env = readEnv()

async function login(credentials: Credentials): Promise<Session> {
  const response = await fetch(`${env.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: env.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: credentials.email, password: credentials.password }),
  })
  const data = (await response.json()) as { access_token?: string; user?: { id: string }; error_code?: string }
  if (response.status !== 200 || !data.access_token || !data.user) {
    throw new Error(
      `Не удалось войти как ${credentials.email}: ${response.status} ${data.error_code ?? ''}. Проверьте тестовые аккаунты.`,
    )
  }
  return { token: data.access_token, uid: data.user.id }
}

async function request(
  path: string,
  options: { method?: string; token: string; body?: unknown; prefer?: string },
): Promise<{ status: number; data: unknown }> {
  const response = await fetch(`${env.url}/rest/v1/${path}`, {
    method: options.method ?? 'GET',
    headers: {
      apikey: env.key,
      Authorization: `Bearer ${options.token}`,
      'Content-Type': 'application/json',
      ...(options.prefer ? { Prefer: options.prefer } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
  const text = await response.text()
  return { status: response.status, data: text ? JSON.parse(text) : null }
}

function taskBody(id: string, title: string, userId?: string) {
  return {
    id,
    ...(userId ? { user_id: userId } : {}),
    title,
    description: '',
    priority: 'normal',
    due_date: null,
    done: false,
    created_at: new Date().toISOString(),
    completed_at: null,
  }
}

describe('RLS: изоляция задач между аккаунтами', () => {
  it('B не видит, не меняет и не удаляет задачу A', { timeout: 30000 }, async () => {
    const a = await login(A)
    const b = await login(B)
    const id = `rls-${Date.now()}`
    const query = `id=eq.${encodeURIComponent(id)}`
    let created = false

    try {
      const create = await request('tasks', {
        method: 'POST',
        token: a.token,
        prefer: 'return=representation',
        body: taskBody(id, 'RLS: задача A'),
      })
      assert.equal(create.status, 201, 'A не смог создать задачу')
      const createdRow = (create.data as Array<{ user_id: string }>)[0]
      assert.equal(createdRow.user_id, a.uid, 'user_id не подставился из auth.uid()')
      created = true

      const bSelect = await request(`tasks?select=id&${query}`, { token: b.token })
      assert.deepEqual(bSelect.data, [], 'B видит задачу A')

      const bPatch = await request(`tasks?${query}`, {
        method: 'PATCH',
        token: b.token,
        body: { title: 'взлом' },
      })
      assert.equal(bPatch.status, 204)

      const aAfterPatch = await request(`tasks?select=id,title&${query}`, { token: a.token })
      assert.equal(
        (aAfterPatch.data as Array<{ title: string }>)[0]?.title,
        'RLS: задача A',
        'B изменил задачу A',
      )

      const bDelete = await request(`tasks?${query}`, { method: 'DELETE', token: b.token })
      assert.equal(bDelete.status, 204)

      const aAfterDelete = await request(`tasks?select=id&${query}`, { token: a.token })
      assert.equal((aAfterDelete.data as unknown[]).length, 1, 'B удалил задачу A')
    } finally {
      if (created) {
        await request(`tasks?${query}`, { method: 'DELETE', token: a.token })
      }
    }
  })

  it('A не может вставить задачу с user_id аккаунта B', { timeout: 30000 }, async () => {
    const a = await login(A)
    const b = await login(B)
    const id = `spoof-${Date.now()}`

    const response = await request('tasks', {
      method: 'POST',
      token: a.token,
      prefer: 'return=representation',
      body: taskBody(id, 'Подмена владельца', b.uid),
    })

    assert.equal(response.status, 403, 'RLS with check пропустил чужой user_id')
  })
})

describe('RLS: еженедельные заметки', () => {
  it('B не видит и не меняет заметку A', { timeout: 30000 }, async () => {
    const a = await login(A)
    const b = await login(B)
    const week = startOfWeek()
    const query = `week_start=eq.${week}`
    const content = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'A' }] }] }

    try {
      const upsert = await request('weekly_notes', {
        method: 'POST',
        token: a.token,
        prefer: 'resolution=merge-duplicates,return=representation',
        body: { user_id: a.uid, week_start: week, content, updated_at: new Date().toISOString() },
      })
      assert.equal(upsert.status, 201, 'A не смог сохранить заметку')

      const bSelect = await request(`weekly_notes?select=week_start&${query}`, { token: b.token })
      assert.deepEqual(bSelect.data, [], 'B видит заметку A')

      const bPatch = await request(`weekly_notes?${query}`, {
        method: 'PATCH',
        token: b.token,
        body: { content: { type: 'doc', content: [] } },
      })
      assert.equal(bPatch.status, 204)

      const aAfter = await request(`weekly_notes?select=content&${query}`, { token: a.token })
      const rows = aAfter.data as Array<{ content: typeof content }>
      assert.equal(rows[0]?.content.content?.[0]?.content?.[0]?.text, 'A', 'B изменил заметку A')
    } finally {
      await request(`weekly_notes?${query}`, { method: 'DELETE', token: a.token })
    }
  })

  it('week_start обязан быть понедельником', { timeout: 30000 }, async () => {
    const a = await login(A)
    const tuesday = '2026-12-08'

    const response = await request('weekly_notes', {
      method: 'POST',
      token: a.token,
      prefer: 'return=representation',
      body: { user_id: a.uid, week_start: tuesday, content: { type: 'doc', content: [] } },
    })

    assert.equal(response.status, 400, 'check-ограничение пропустило не понедельник')
  })
})

describe('RLS: анонимный доступ', () => {
  it('anon не читает tasks, gamification и weekly_notes', { timeout: 30000 }, async () => {
    for (const table of ['tasks', 'gamification', 'weekly_notes']) {
      const response = await fetch(`${env.url}/rest/v1/${table}?select=*&limit=1`, {
        headers: { apikey: env.key },
      })
      assert.ok(
        [401, 403].includes(response.status),
        `${table}: anon получил ${response.status}, ожидался 401/403`,
      )
    }
  })
})
