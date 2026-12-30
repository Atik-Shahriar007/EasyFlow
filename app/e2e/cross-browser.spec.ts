import { expect, test } from '@playwright/test'
import { goTo, resetApp, taskRow } from './helpers'

test('core capture, persistence, palette, and theme flow works in this browser', async ({
  page,
}) => {
  await resetApp(page)

  await page.keyboard.press('n')
  const createDialog = page.getByRole('dialog', { name: 'Add a task' })
  await expect(createDialog).toBeVisible()
  await createDialog.getByLabel('Title').fill('Cross browser task')
  await createDialog.getByRole('button', { name: 'Add task' }).click()
  await expect(createDialog).toBeHidden()
  await expect(taskRow(page, 'Cross browser task')).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Tasks' })).toBeVisible()
  await expect(taskRow(page, 'Cross browser task')).toBeVisible()

  await page.getByRole('button', { name: 'Search and commands' }).click()
  await page.getByRole('combobox').fill('cross')
  await page.keyboard.press('Enter')
  const editDialog = page.getByRole('dialog', { name: 'Edit task' })
  await expect(editDialog.getByLabel('Title')).toHaveValue('Cross browser task')
  await editDialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(editDialog).toBeHidden()

  await goTo(page, '/settings')
  await page.getByRole('button', { name: 'Dark' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(
    await page.evaluate(() => getComputedStyle(document.body).backgroundColor),
  ).toBe('rgb(19, 18, 24)')
})
