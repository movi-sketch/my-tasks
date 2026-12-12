import { expect, test } from '@playwright/test'
import { startOfWeek } from '../../src/lib/week'
import { deleteWeeklyNote, login } from './helpers'

const RAW_SITE = process.env.SMOKE_BASE_URL || 'https://movi-sketch.github.io/my-tasks/'
const SITE = RAW_SITE.endsWith('/') ? RAW_SITE : `${RAW_SITE}/`
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Значение из PowerShell/CI иногда приходит с кавычками, BOM, префиксом
// SMOKE_TEST_EMAIL= или лишними символами. Достаём сам адрес.
function normalizeEmail(value: string | undefined): string {
  const raw = (value ?? '').replace(/^\uFEFF/, '').trim()
  const extracted = raw.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)?.[0]
  if (extracted) return extracted
  return raw
    .replace(/^SMOKE_TEST_EMAIL\s*=\s*/i, '')
    .trim()
    .replace(/^["'<]+/, '')
    .replace(/["'>]+$/, '')
    .trim()
}

const EMAIL = normalizeEmail(process.env.SMOKE_TEST_EMAIL)
const PASSWORD = process.env.SMOKE_TEST_PASSWORD
const hasCredentials = Boolean(EMAIL && PASSWORD)
const IS_PREVIEW = process.env.E2E_PREVIEW === '1'
const MISSING_CREDENTIALS = 'SMOKE_TEST_EMAIL и SMOKE_TEST_PASSWORD не заданы'
const SMOKE_ONLY = 'Smoke выполняется по опубликованному сайту, не по preview'

function smokeCredentials(): { email: string; password: string } {
  if (!EMAIL || !PASSWORD) throw new Error(MISSING_CREDENTIALS)
  if (!EMAIL_REGEX.test(EMAIL)) {
    throw new Error(
      'SMOKE_TEST_EMAIL имеет неверный формат: уберите кавычки, пробелы и лишние символы',
    )
  }
  return { email: EMAIL, password: PASSWORD }
}

test('маршрут /notes доступен без сессии', async ({ page }) => {
  test.skip(IS_PREVIEW, SMOKE_ONLY)

  await test.step('открыть опубликованный /notes', async () => {
    await page.goto(`${SITE}notes`)
  })

  await test.step('проверить экран входа', async () => {
    await expect(page.getByRole('img', { name: 'Aweek' })).toBeVisible()
    await expect(page.getByLabel('Email')).toBeVisible()
    await expect(page.getByLabel('Пароль', { exact: true })).toBeVisible()
  })
})

test('заметки: вход, форматирование, автосохранение и F5', async ({ page }) => {
  test.skip(IS_PREVIEW, SMOKE_ONLY)
  test.skip(!hasCredentials, MISSING_CREDENTIALS)
  const credentials = smokeCredentials()
  const week = startOfWeek()
  const text = `Smoke notes ${Date.now()}`

  try {
    await deleteWeeklyNote(credentials.email, credentials.password, week)

    await test.step('войти тестовым аккаунтом', async () => {
      await login(page, credentials, SITE)
    })

    await test.step('открыть вкладку «Заметки»', async () => {
      await page.getByRole('link', { name: 'Заметки' }).click()
      await expect(page).toHaveURL(/\/my-tasks\/notes$/)
      await expect(page.getByRole('heading', { name: 'Заметки' })).toBeVisible()
    })

    const editor = page.locator('.ProseMirror')

    await test.step('ввести текст и включить B + хайлайт', async () => {
      await editor.click()
      await page.keyboard.type(text)
      await expect(editor).toContainText(text)

      await page.keyboard.press('Control+A')
      const saved = page.waitForResponse(
        (response) =>
          response.url().includes('/rest/v1/weekly_notes') &&
          ['POST', 'PATCH'].includes(response.request().method()),
      )
      await page.getByRole('button', { name: 'Полужирный' }).click()
      await page.getByRole('button', { name: 'Выделить: Розовый' }).click()

      await expect(editor.locator('strong').filter({ hasText: text })).toBeVisible()
      await expect(
        editor.locator('span[style*="background-color"]').filter({ hasText: text }),
      ).toBeVisible()
      await saved
    })

    await test.step('проверить сохранение после F5', async () => {
      await page.reload()
      await expect(editor).toContainText(text)
      await expect(editor.locator('strong').filter({ hasText: text })).toBeVisible()
      await expect(
        editor.locator('span[style*="background-color"]').filter({ hasText: text }),
      ).toBeVisible()
    })
  } finally {
    await deleteWeeklyNote(credentials.email, credentials.password, week)
  }
})

test('заметки: стрелки меняют неделю', async ({ page }) => {
  test.skip(IS_PREVIEW, SMOKE_ONLY)
  test.skip(!hasCredentials, MISSING_CREDENTIALS)
  const credentials = smokeCredentials()

  await login(page, credentials, SITE)
  await page.getByRole('link', { name: 'Заметки' }).click()

  const label = page.locator('.notes-week__label')
  const current = await label.textContent()

  await test.step('предыдущая неделя', async () => {
    await page.getByRole('button', { name: 'Предыдущая неделя' }).click()
    await expect(label).not.toHaveText(current ?? '')
    await expect(page.getByRole('button', { name: 'Следующая неделя' })).toBeEnabled()
  })

  await test.step('вернуться к текущей неделе', async () => {
    await page.getByRole('button', { name: 'Следующая неделя' }).click()
    await expect(label).toHaveText(current ?? '')
    await expect(page.getByRole('button', { name: 'Следующая неделя' })).toBeDisabled()
  })
})

test('заметки: мобильная ширина', async ({ page }) => {
  test.skip(IS_PREVIEW, SMOKE_ONLY)
  test.skip(!hasCredentials, MISSING_CREDENTIALS)
  const credentials = smokeCredentials()

  await page.setViewportSize({ width: 375, height: 812 })
  await login(page, credentials, SITE)
  await page.getByRole('link', { name: 'Заметки' }).click()

  await expect(page.getByRole('heading', { name: 'Заметки' })).toBeVisible()
  await expect(page.locator('.notes-week__label')).toBeVisible()
  await expect(page.locator('.ProseMirror')).toBeVisible()
  await expect(page.getByRole('toolbar', { name: 'Форматирование заметки' })).toBeVisible()
})
