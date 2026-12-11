import { expect, test } from '@playwright/test'
import { A, B, createTask, deleteTaskByTitle, login, logout } from './helpers'

test('A и B не видят задачи друг друга, F5 сохраняет сессию', async ({ page }) => {
  const suffix = Date.now()
  const titleA = `E2E A ${suffix}`
  const titleB = `E2E B ${suffix}`

  try {
    await login(page, A)
    await createTask(page, titleA)

    await logout(page)
    await login(page, B)
    await expect(page.getByText(titleA, { exact: true })).toHaveCount(0)

    await createTask(page, titleB)

    await logout(page)
    await login(page, A)
    await expect(page.getByText(titleA, { exact: true })).toBeVisible()
    await expect(page.getByText(titleB, { exact: true })).toHaveCount(0)

    await page.reload()
    await expect(page.getByText(titleA, { exact: true })).toBeVisible()
    await expect(page.getByText(A.email, { exact: true })).toBeVisible()
  } finally {
    await deleteTaskByTitle(A.email, A.password, titleA)
    await deleteTaskByTitle(B.email, B.password, titleB)
  }
})
