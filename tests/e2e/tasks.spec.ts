import { expect, test } from '@playwright/test'
import { A, createTask, deleteTaskByTitle, login } from './helpers'

test('удаление задачи и отмена удаления', async ({ page }) => {
  const title = `E2E undo ${Date.now()}`

  try {
    await login(page, A)
    await createTask(page, title)

    await page.getByText(title, { exact: true }).click()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()

    await page.getByRole('button', { name: 'Удалить', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Удалить', exact: true }).click()

    await expect(page.getByText('Задача удалена', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Отменить' }).click()
    await expect(page.getByText(title, { exact: true })).toBeVisible()
  } finally {
    await deleteTaskByTitle(A.email, A.password, title)
  }
})

test('прямые ссылки на задачу и сброс пароля', async ({ page }) => {
  await login(page, A)

  await page.goto('task/does-not-exist')
  await expect(page.getByText('Задача не найдена')).toBeVisible()

  await page.goto('reset-password')
  await expect(page.getByRole('heading', { name: 'Новый пароль' })).toBeVisible()
})
