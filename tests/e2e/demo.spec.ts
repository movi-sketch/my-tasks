import { expect, test } from '@playwright/test'
import { createTask } from './helpers'

test('демо-режим: вход, задача, F5, выход', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Войти в демо-режиме' }).click()
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await expect(page.getByText('Демо', { exact: true })).toBeVisible()

  const title = `Демо ${Date.now()}`
  await createTask(page, title)

  await page.reload()
  await expect(page.getByText(title, { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Выйти' }).click()
  await expect(page.getByLabel('Email')).toBeVisible()
})
