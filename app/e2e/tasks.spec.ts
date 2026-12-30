import { expect, test } from '@playwright/test'
import { createTask, goTo, localDate, resetApp, taskRow } from './helpers'

test.beforeEach(async ({ page }) => {
  await resetApp(page)
})

test('creates a task with details, importance, and estimate, and persists it', async ({
  page,
}) => {
  await goTo(page, '/tasks')
  await createTask(page, {
    title: 'Write project brief',
    details: 'Outline scope for Friday',
    dueDate: localDate(0),
    plannedFor: localDate(0),
    important: true,
    estimate: '30',
  })

  await expect(page.getByRole('status').filter({ hasText: 'Task added.' })).toBeVisible()
  const row = taskRow(page, 'Write project brief')
  await expect(row).toBeVisible()
  await expect(row).toContainText('Outline scope for Friday')
  await expect(row).toContainText('Important')
  await expect(row).toContainText('Today')
  await expect(row).toContainText('Planned today')
  await expect(row).toContainText('30 min estimate')

  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Tasks' })).toBeVisible()
  await expect(taskRow(page, 'Write project brief')).toContainText('Outline scope for Friday')
  await expect(page.getByText('Saved locally')).toBeVisible()
})

test('edits a task and shows it in the Today plan and upcoming agenda', async ({ page }) => {
  await goTo(page, '/tasks')
  await createTask(page, {
    title: 'Draft plan',
    dueDate: localDate(5),
    plannedFor: localDate(0),
  })

  await taskRow(page, 'Draft plan')
    .getByRole('button', { name: 'Edit task: Draft plan' })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Edit task' })
  await dialog.getByLabel('Title').fill('Draft launch plan')
  await dialog.getByLabel('Details').fill('Share with the team')
  await dialog.getByLabel('Due date').fill(localDate(5))
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('status').filter({ hasText: 'Task updated.' })).toBeVisible()
  await expect(taskRow(page, 'Draft launch plan')).toContainText('Share with the team')

  await goTo(page, '/')
  await expect(
    page.getByRole('region', { name: "Today's plan" }).getByText('Draft launch plan'),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Next 7 days' })).toBeVisible()
})

test('filters, searches, completes, and keeps counts consistent', async ({ page }) => {
  await goTo(page, '/tasks')
  await createTask(page, { title: 'Alpha report', dueDate: localDate(0) })
  await createTask(page, { title: 'Beta planning', plannedFor: localDate(1) })

  await page.getByRole('button', { name: 'Today (1)' }).click()
  await expect(taskRow(page, 'Alpha report')).toBeVisible()
  await expect(taskRow(page, 'Beta planning')).toHaveCount(0)

  await page.getByRole('button', { name: 'Upcoming (1)' }).click()
  await expect(taskRow(page, 'Beta planning')).toBeVisible()
  await expect(taskRow(page, 'Alpha report')).toHaveCount(0)

  await page.getByRole('button', { name: 'All tasks (2)' }).click()
  await page.getByLabel('Search tasks').fill('alpha')
  await expect(page.getByText('Showing 1 of 2 tasks')).toBeVisible()
  await expect(taskRow(page, 'Alpha report')).toBeVisible()
  await expect(taskRow(page, 'Beta planning')).toHaveCount(0)

  await page.getByLabel('Search tasks').fill('zzzz')
  await expect(page.getByText('No tasks match these views')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByText('Showing 2 of 2 tasks')).toBeVisible()
  await expect(page.getByLabel('Search tasks')).toHaveValue('')

  await taskRow(page, 'Alpha report').getByRole('checkbox', { name: 'Complete task: Alpha report' }).check()
  await page.getByRole('button', { name: 'Completed (1)' }).click()
  await expect(taskRow(page, 'Alpha report')).toBeVisible()
  await expect(taskRow(page, 'Alpha report').getByRole('checkbox')).toBeChecked()
})

test('deletes a task with undo and plans a task for today from its menu', async ({ page }) => {
  await goTo(page, '/tasks')
  await createTask(page, { title: 'Inbox task' })
  await createTask(page, { title: 'Temporary task' })

  const temporary = taskRow(page, 'Temporary task')
  await temporary.getByRole('button', { name: 'Task actions: Temporary task' }).click()
  await page.getByRole('menuitem', { name: 'Delete task' }).click()
  await expect(taskRow(page, 'Temporary task')).toHaveCount(0)
  await page.getByRole('status').getByRole('button', { name: 'Undo' }).click()
  await expect(taskRow(page, 'Temporary task')).toBeVisible()

  const inbox = taskRow(page, 'Inbox task')
  await inbox.getByRole('button', { name: 'Task actions: Inbox task' }).click()
  await page.getByRole('menuitem', { name: 'Plan for today' }).click()
  await expect(inbox).toContainText('Planned today')

  await goTo(page, '/')
  await expect(
    page.getByRole('region', { name: "Today's plan" }).getByText('Inbox task'),
  ).toBeVisible()
})

test('recurring tasks spawn one successor, can be skipped, and survive reload', async ({
  page,
}) => {
  await goTo(page, '/tasks')
  await createTask(page, {
    title: 'Weekly review',
    dueDate: localDate(0),
    repeat: 'weekly',
  })

  await taskRow(page, 'Weekly review')
    .getByRole('checkbox', { name: 'Complete task: Weekly review' })
    .check()

  await expect(page.getByRole('checkbox', { name: 'Mark incomplete: Weekly review' })).toHaveCount(1)
  await expect(page.getByRole('checkbox', { name: 'Complete task: Weekly review' })).toHaveCount(1)

  const openRow = page
    .locator('li')
    .filter({ has: page.getByRole('checkbox', { name: 'Complete task: Weekly review' }) })

  await openRow.getByRole('button', { name: 'Edit task: Weekly review' }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit task' })
  await expect(dialog.getByLabel('Due date')).toHaveValue(localDate(7))
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()

  await openRow.getByRole('button', { name: 'Task actions: Weekly review' }).click()
  await page.getByRole('menuitem', { name: 'Skip to next occurrence' }).click()

  await openRow.getByRole('button', { name: 'Edit task: Weekly review' }).click()
  await expect(page.getByRole('dialog', { name: 'Edit task' }).getByLabel('Due date')).toHaveValue(localDate(14))
  await page.getByRole('dialog', { name: 'Edit task' }).getByRole('button', { name: 'Cancel' }).click()

  await page.reload()
  await expect(page.getByText('Weekly review')).toHaveCount(2)
})

test('stops a recurring task from the task menu', async ({ page }) => {
  await goTo(page, '/tasks')
  await createTask(page, {
    title: 'Daily standup',
    dueDate: localDate(0),
    repeat: 'weekly',
  })
  const row = taskRow(page, 'Daily standup')
  await row.getByRole('button', { name: 'Task actions: Daily standup' }).click()
  await page.getByRole('menuitem', { name: 'Stop repeating' }).click()
  await expect(row).not.toContainText('Weekly')
  await row.getByRole('button', { name: 'Edit task: Daily standup' }).click()
  await expect(page.getByRole('dialog', { name: 'Edit task' }).getByLabel('Repeat')).toHaveValue(
    'none',
  )
})
