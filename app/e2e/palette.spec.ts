import { expect, test } from '@playwright/test'
import { createTask, goTo, resetApp, taskRow } from './helpers'

test.beforeEach(async ({ page }) => {
  await resetApp(page)
})

test('searches across tasks, notes, and projects and deep-links into each item', async ({
  page,
}) => {
  await goTo(page, '/tasks')
  await createTask(page, { title: 'Alpha report', details: 'Quarterly numbers' })

  await goTo(page, '/notes')
  await page.getByRole('button', { name: 'New note' }).click()
  const noteDialog = page.getByRole('dialog', { name: 'Capture a thought' })
  await noteDialog.getByLabel('Title').fill('Beta note')
  await noteDialog.getByLabel('Your note').fill('Campus routes')
  await noteDialog.getByRole('button', { name: 'Save note' }).click()
  await expect(noteDialog).toBeHidden()

  await goTo(page, '/projects')
  await page.getByRole('button', { name: 'New project' }).click()
  const projectDialog = page.getByRole('dialog', { name: 'Start a project' })
  await projectDialog.getByLabel('Project name').fill('Gamma project')
  await projectDialog.getByRole('button', { name: 'Create project' }).click()
  await expect(projectDialog).toBeHidden()

  await goTo(page, '/')
  await page.keyboard.press('Control+k')
  const palette = page.getByRole('dialog', { name: 'Search and commands' })
  await expect(palette).toBeVisible()
  const input = palette.getByRole('combobox', {
    name: 'Search tasks, notes, projects, and commands',
  })
  await expect(input).toBeFocused()

  await input.fill('alpha')
  const taskOption = palette.getByRole('option', { name: /Alpha report/ })
  await expect(taskOption).toHaveAttribute('aria-selected', 'true')
  await input.press('Enter')
  await expect(palette).toBeHidden()
  await expect(page).toHaveURL(/\/tasks\?task=/)
  const editTask = page.getByRole('dialog', { name: 'Edit task' })
  await expect(editTask.getByLabel('Title')).toHaveValue('Alpha report')
  await editTask.getByRole('button', { name: 'Cancel' }).click()
  await expect(editTask).toBeHidden()
  await expect(page).toHaveURL(/\/tasks$/)

  await page.keyboard.press('/')
  await expect(palette).toBeVisible()
  await input.fill('beta')
  await expect(palette.getByRole('option', { name: /Beta note/ })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await input.press('Enter')
  await expect(page).toHaveURL(/\/notes\?note=/)
  const editNote = page.getByRole('dialog', { name: 'Edit note' })
  await expect(editNote.getByLabel('Title')).toHaveValue('Beta note')
  await editNote.getByRole('button', { name: 'Cancel' }).click()
  await expect(editNote).toBeHidden()
  await expect(page).toHaveURL(/\/notes$/)

  await page.getByRole('button', { name: 'Search and commands' }).click()
  await expect(palette).toBeVisible()
  await input.fill('gamma')
  await palette.getByRole('option', { name: /Gamma project/ }).click()
  await expect(palette).toBeHidden()
  await expect(page).toHaveURL(/\/projects\/[0-9a-z-]+$/i)
  await expect(page.getByRole('heading', { level: 1, name: 'Gamma project' })).toBeVisible()
})

test('supports keyboard shortcuts for quick capture, shortcut help, and quick actions', async ({
  page,
}) => {
  await goTo(page, '/')
  await page.keyboard.press('n')
  await expect(page).toHaveURL(/\/tasks\?new=1$/)
  const addTask = page.getByRole('dialog', { name: 'Add a task' })
  await expect(addTask).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(addTask).toBeHidden()
  await expect(page).toHaveURL(/\/tasks$/)

  await page.keyboard.press('?')
  const help = page.getByRole('dialog', { name: 'Keyboard shortcuts' })
  await expect(help).toBeVisible()
  await expect(help).toContainText('New task')
  await expect(help).toContainText('Search tasks, notes, projects, and commands')
  await page.keyboard.press('Escape')
  await expect(help).toBeHidden()

  await goTo(page, '/')
  await page.keyboard.press('/')
  const palette = page.getByRole('dialog', { name: 'Search and commands' })
  const input = palette.getByRole('combobox', {
    name: 'Search tasks, notes, projects, and commands',
  })
  await input.fill('new note')
  await expect(palette.getByRole('option', { name: /New note/ })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await input.press('Enter')
  await expect(page).toHaveURL(/\/notes\?new=1$/)
  const addNote = page.getByRole('dialog', { name: 'Capture a thought' })
  await expect(addNote).toBeVisible()
  await addNote.getByRole('button', { name: 'Cancel' }).click()
  await expect(addNote).toBeHidden()
  await expect(page).toHaveURL(/\/notes$/)

  await page.keyboard.press('/')
  await input.fill('zzzzzz')
  await expect(palette.getByText('No matching tasks, notes, projects, or commands.')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(palette).toBeHidden()
})

test('plans a task for tomorrow and shows it in the upcoming agenda', async ({ page }) => {
  await goTo(page, '/tasks')
  await createTask(page, { title: 'Tomorrow task' })

  const row = taskRow(page, 'Tomorrow task')
  await row.getByRole('button', { name: 'Task actions: Tomorrow task' }).click()
  await page.getByRole('menuitem', { name: 'Plan for tomorrow' }).click()
  await expect(row).toContainText('Planned Tomorrow')

  await goTo(page, '/')
  const upcoming = page.getByRole('region', { name: /Upcoming tasks for / })
  await expect(upcoming).toContainText('Tomorrow task')
})
