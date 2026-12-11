import { expect, test } from '@playwright/test'
import { A, login } from './helpers'

test.describe('мобильный вид', () => {
  test.use({ viewport: { width: 375, height: 812 } })

  test('вход и основные элементы списка', async ({ page }) => {
    await login(page, A)

    await expect(page.getByRole('heading', { name: 'Мои задачи' })).toBeVisible()
    await expect(page.getByRole('button', { name: '+ Добавить задачу' }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible()
  })
})
