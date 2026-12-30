import { expect, test } from '@playwright/test'
import { createTask, goTo, localDate, resetApp } from './helpers'

test.beforeEach(async ({ page }) => {
  await resetApp(page)
  await goTo(page, '/priority')
})

test('places tasks into derived quadrants and adjusts manual overrides', async ({ page }) => {
  await createTask(page, { title: 'Do first now', dueDate: localDate(0), important: true })
  await createTask(page, { title: 'Schedule item', dueDate: localDate(5), important: true })
  await createTask(page, { title: 'Quick win', dueDate: localDate(0) })
  await createTask(page, { title: 'Later item' })

  const doFirst = page.getByRole('region', { name: 'Do first' })
  const schedule = page.getByRole('region', { name: 'Schedule' })
  const quickWins = page.getByRole('region', { name: 'Quick wins' })
  const later = page.getByRole('region', { name: 'Later' })

  await expect(doFirst.getByRole('button', { name: 'Edit task: Do first now' })).toBeVisible()
  await expect(schedule.getByRole('button', { name: 'Edit task: Schedule item' })).toBeVisible()
  await expect(quickWins.getByRole('button', { name: 'Edit task: Quick win' })).toBeVisible()
  await expect(later.getByRole('button', { name: 'Edit task: Later item' })).toBeVisible()

  // Manual urgency override moves the task and can be reset to automatic.
  await page.getByRole('button', { name: 'Mark urgent: Schedule item' }).click()
  await expect(doFirst.getByRole('button', { name: 'Edit task: Schedule item' })).toBeVisible()
  await page.getByRole('button', { name: 'Auto: use automatic urgency for Schedule item' }).click()
  await expect(schedule.getByRole('button', { name: 'Edit task: Schedule item' })).toBeVisible()

  // Changing importance moves the task to another quadrant.
  await page.getByRole('button', { name: 'Mark important: Quick win' }).click()
  await expect(doFirst.getByRole('button', { name: 'Edit task: Quick win' })).toBeVisible()

  // Completing a task removes it from the board.
  await later.getByRole('checkbox', { name: 'Complete task: Later item' }).click()
  await expect(later.getByRole('button', { name: 'Edit task: Later item' })).toHaveCount(0)

  await page.reload()
  await expect(doFirst.getByRole('button', { name: 'Edit task: Quick win' })).toBeVisible()
  await expect(schedule.getByRole('button', { name: 'Edit task: Schedule item' })).toBeVisible()
  await expect(later.getByRole('button', { name: 'Edit task: Later item' })).toHaveCount(0)
})

test('urgent overrides persist and show the reset control', async ({ page }) => {
  await createTask(page, { title: 'Override me', dueDate: localDate(5), important: true })
  const schedule = page.getByRole('region', { name: 'Schedule' })
  await expect(schedule.getByRole('button', { name: 'Edit task: Override me' })).toBeVisible()

  await schedule.getByRole('button', { name: 'Mark urgent: Override me' }).click()
  await page.reload()
  await expect(
    page.getByRole('region', { name: 'Do first' }).getByRole('button', { name: 'Edit task: Override me' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Auto: use automatic urgency for Override me' }),
  ).toBeVisible()
})
