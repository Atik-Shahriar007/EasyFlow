import { expect, test, type Page } from '@playwright/test'
import { goTo, localDate, resetApp, taskRow } from './helpers'

async function createProject(
  page: Page,
  values: { name: string; description?: string },
) {
  await page.getByRole('button', { name: 'New project' }).click()
  const dialog = page.getByRole('dialog', { name: 'Start a project' })
  await dialog.getByLabel('Project name').fill(values.name)
  if (values.description) await dialog.getByLabel('Description').fill(values.description)
  await dialog.getByRole('button', { name: 'Create project' }).click()
  await expect(dialog).toBeHidden()
}

test.beforeEach(async ({ page }) => {
  await resetApp(page)
  await goTo(page, '/projects')
})

test('creates a project, rejects duplicates, and adds a task from the card', async ({
  page,
}) => {
  await createProject(page, { name: 'Semester 4', description: 'Coursework' })
  const card = page.locator('article').filter({ hasText: 'Semester 4' })
  await expect(card).toContainText('Coursework')
  await expect(card).toContainText('0 open · 0 done')

  await page.getByRole('button', { name: 'New project' }).click()
  const duplicate = page.getByRole('dialog', { name: 'Start a project' })
  await duplicate.getByLabel('Project name').fill('semester 4')
  await duplicate.getByRole('button', { name: 'Create project' }).click()
  await expect(duplicate.getByText('A project with this name already exists.')).toBeVisible()
  await duplicate.getByRole('button', { name: 'Cancel' }).click()
  await expect(duplicate).toBeHidden()

  await card.getByRole('button', { name: 'Add task to Semester 4' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add a task' })
  await dialog.getByLabel('Title').fill('Read chapter 6')
  await dialog.getByLabel('Due date').fill(localDate(0))
  await expect(dialog.getByLabel('Project').locator('option:checked')).toHaveText(
    'Semester 4',
  )
  await dialog.getByRole('button', { name: 'Add task' }).click()

  await expect(page.getByRole('status').filter({ hasText: 'Task added.' })).toBeVisible()
  await expect(card).toContainText('1 open · 0 done')
  await expect(card).toContainText('Read chapter 6')
})

test('edits, archives, restores, and deletes a project while keeping its tasks', async ({
  page,
}) => {
  await createProject(page, { name: 'Semester 4', description: 'Coursework' })
  await page
    .locator('article')
    .filter({ hasText: 'Semester 4' })
    .getByRole('button', { name: 'Add task to Semester 4' })
    .click()
  const addDialog = page.getByRole('dialog', { name: 'Add a task' })
  await addDialog.getByLabel('Title').fill('Read chapter 6')
  await addDialog.getByRole('button', { name: 'Add task' }).click()

  await page.getByRole('link', { name: 'Semester 4' }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Semester 4' })).toBeVisible()
  await expect(page.getByText('1 open · 0 done · 1 total')).toBeVisible()

  await taskRow(page, 'Read chapter 6').getByRole('checkbox').check()
  await expect(page.getByText('0 open · 1 done · 1 total')).toBeVisible()
  await expect(
    page.getByRole('progressbar', { name: 'Semester 4 progress' }),
  ).toHaveAttribute('aria-valuenow', '100')

  await page.getByRole('button', { name: 'Project actions: Semester 4' }).click()
  await page.getByRole('menuitem', { name: 'Edit project' }).click()
  const editDialog = page.getByRole('dialog', { name: 'Edit project' })
  await editDialog.getByLabel('Project name').fill('Semester 5')
  await editDialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Semester 5' })).toBeVisible()

  await page.getByRole('button', { name: 'Project actions: Semester 5' }).click()
  await page.getByRole('menuitem', { name: 'Archive project' }).click()
  const summary = page.getByRole('region', { name: 'Project progress' })
  await expect(summary.getByText('Archived')).toBeVisible()

  await page.getByRole('link', { name: 'All projects' }).click()
  await expect(page.getByRole('heading', { name: 'Archived projects' })).toBeVisible()
  await page.getByRole('link', { name: 'Semester 5' }).click()
  await page.getByRole('button', { name: 'Project actions: Semester 5' }).click()
  await page.getByRole('menuitem', { name: 'Restore project' }).click()
  await expect(summary.getByText('Archived')).toHaveCount(0)

  await page.getByRole('button', { name: 'Project actions: Semester 5' }).click()
  await page.getByRole('menuitem', { name: 'Delete project' }).click()
  const confirmDialog = page.getByRole('dialog', { name: 'Delete project?' })
  await expect(confirmDialog).toContainText('stay in EasyFlow')
  await confirmDialog.getByRole('button', { name: 'Delete project' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Semester 5' })).toHaveCount(0)

  await goTo(page, '/tasks')
  await expect(taskRow(page, 'Read chapter 6')).toBeVisible()
  await expect(taskRow(page, 'Read chapter 6')).not.toContainText('Semester 5')
})
