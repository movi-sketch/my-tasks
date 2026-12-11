import { expect, test } from '@playwright/test'
import { startOfWeek } from '../../src/lib/week'
import { A, deleteWeeklyNote, login } from './helpers'

test('заметки: навигация, форматирование и сохранение', async ({ page }) => {
  const week = startOfWeek()
  const text = `E2E заметка ${Date.now()}`

  try {
    // QA-аккаунт мог сохранить заметку в прошлом прогоне — начинаем с чистого листа.
    await deleteWeeklyNote(A.email, A.password, week)
    await login(page, A)
    await page.getByRole('link', { name: 'Заметки' }).click()

    await expect(page.getByRole('heading', { name: 'Заметки' })).toBeVisible()
    const editor = page.locator('.ProseMirror')
    await editor.click()
    await page.keyboard.type(text)
    await expect(editor).toContainText(text)

    // Ждём автосохранение (debounce 800 мс).
    await expect(page.getByText(/Сохранено в/)).toBeVisible({ timeout: 15000 })

    await page.keyboard.press('Control+A')
    const saved = page.waitForResponse(
      (response) =>
        response.url().includes('/rest/v1/weekly_notes') &&
        ['POST', 'PATCH'].includes(response.request().method()),
    )
    await page.getByRole('button', { name: 'Полужирный' }).click()
    await expect(editor.locator('strong').filter({ hasText: text })).toContainText(text)
    await saved

    await page.reload()
    await expect(page.locator('.ProseMirror')).toContainText(text)
    await expect(page.locator('.ProseMirror strong').filter({ hasText: text })).toContainText(text)
  } finally {
    await deleteWeeklyNote(A.email, A.password, week)
  }
})

test('заметки: переход к предыдущей неделе', async ({ page }) => {
  await login(page, A)
  await page.getByRole('link', { name: 'Заметки' }).click()
  await expect(page.getByRole('heading', { name: 'Заметки' })).toBeVisible()

  const currentLabel = await page.locator('.notes-week__label').textContent()
  await page.getByRole('button', { name: 'Предыдущая неделя' }).click()

  await expect(page.locator('.notes-week__label')).not.toHaveText(currentLabel ?? '')
  await expect(page.getByRole('button', { name: 'Следующая неделя' })).toBeEnabled()
})
