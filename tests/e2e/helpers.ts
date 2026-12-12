import { expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

function readLocalEnv(): Record<string, string> {
  try {
    const text = readFileSync(new URL('../../.env.local', import.meta.url), 'utf8')
    const values: Record<string, string> = {}
    for (const line of text.split(/\r?\n/)) {
      if (!line || line.startsWith('#') || !line.includes('=')) continue
      const index = line.indexOf('=')
      values[line.slice(0, index).trim()] = line.slice(index + 1).trim()
    }
    return values
  } catch {
    return {}
  }
}

const localEnv = readLocalEnv()

function testAccount(emailKey: string, passwordKey: string) {
  return {
    email: process.env[emailKey] ?? localEnv[emailKey] ?? '',
    password: process.env[passwordKey] ?? localEnv[passwordKey] ?? '',
  }
}

// QA-аккаунты для E2E/RLS. Значения берутся из env или .env.local, не из кода.
export const A = testAccount('E2E_TEST_EMAIL_A', 'E2E_TEST_PASSWORD_A')
export const B = testAccount('E2E_TEST_EMAIL_B', 'E2E_TEST_PASSWORD_B')

interface SupabaseEnv {
  url: string
  key: string
}

function loadSupabaseEnv(): SupabaseEnv | null {
  const url = localEnv.VITE_SUPABASE_URL
  const key = localEnv.VITE_SUPABASE_PUBLISHABLE_KEY || localEnv.VITE_SUPABASE_ANON_KEY
  return url && key ? { url, key } : null
}

/** Вход через UI. Если уже вошли — сначала выходит. */
export async function login(
  page: Page,
  credentials: { email: string; password: string },
  baseUrl?: string,
): Promise<void> {
  await page.goto(baseUrl ?? './')

  if (await page.getByRole('button', { name: 'Выйти' }).isVisible()) {
    await page.getByRole('button', { name: 'Выйти' }).click()
  }

  // На первом запуске диалог открыт в режиме регистрации — переключаемся на вход.
  const switchToLogin = page.getByRole('button', { name: 'Уже есть аккаунт? Войти' })
  if (await switchToLogin.isVisible()) {
    await switchToLogin.click()
  }

  await page.getByLabel('Email').fill(credentials.email)
  await page.getByLabel('Пароль', { exact: true }).fill(credentials.password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()

  try {
    await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible({ timeout: 15_000 })
  } catch {
    const alert = await page.locator('[role="alert"]').first().textContent().catch(() => null)
    const reason = alert?.trim() ? `: ${alert.trim()}` : ''
    throw new Error(
      `Не удалось войти тестовым аккаунтом${reason}. Проверьте тестовый аккаунт и его пароль в Supabase.`,
    )
  }

  await expect(page.getByText(credentials.email, { exact: true })).toBeVisible()
}

export async function logout(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Выйти' }).click()
  await expect(page.getByLabel('Email')).toBeVisible()
}

export async function createTask(page: Page, title: string): Promise<void> {
  await page.getByRole('button', { name: '+ Добавить задачу' }).first().click()

  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('Например, сдать отчёт за квартал').fill(title)
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click()

  await expect(dialog).toBeHidden()
  await expect(page.getByText(title, { exact: true })).toBeVisible()
}

/** Удаляет задачу по точному заголовку через Supabase REST; тихо пропускает, если .env.local нет. */
export async function deleteTaskByTitle(
  email: string,
  password: string,
  title: string,
): Promise<void> {
  const env = loadSupabaseEnv()
  if (!env) return

  const authResponse = await fetch(`${env.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: env.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (authResponse.status !== 200) return
  const session = (await authResponse.json()) as { access_token?: string }
  if (!session.access_token) return

  const headers = {
    apikey: env.key,
    Authorization: `Bearer ${session.access_token}`,
  }

  const listResponse = await fetch(
    `${env.url}/rest/v1/tasks?select=id&title=eq.${encodeURIComponent(title)}`,
    { headers },
  )
  if (listResponse.status !== 200) return
  const rows = (await listResponse.json()) as Array<{ id: string }>

  for (const row of rows) {
    await fetch(`${env.url}/rest/v1/tasks?id=eq.${encodeURIComponent(row.id)}`, {
      method: 'DELETE',
      headers,
    })
  }
}

/** Удаляет заметку за неделю (week_start — понедельник) через Supabase REST. */
export async function deleteWeeklyNote(
  email: string,
  password: string,
  weekStart: string,
): Promise<void> {
  const env = loadSupabaseEnv()
  if (!env) return

  const authResponse = await fetch(`${env.url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: env.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (authResponse.status !== 200) return
  const session = (await authResponse.json()) as { access_token?: string }
  if (!session.access_token) return

  await fetch(
    `${env.url}/rest/v1/weekly_notes?week_start=eq.${encodeURIComponent(weekStart)}`,
    {
      method: 'DELETE',
      headers: {
        apikey: env.key,
        Authorization: `Bearer ${session.access_token}`,
      },
    },
  )
}
