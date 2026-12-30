import { expect, test } from '@playwright/test'
import { createTask, goTo, resetApp, taskRow } from './helpers'

async function installMiddayClock(page: import('@playwright/test').Page) {
  const now = new Date()
  const midday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0)
  await page.clock.install({ time: midday })
}

test.beforeEach(async ({ page }) => {
  await resetApp(page)
})

test('logs a completed task-bound focus session and shows estimate vs actual', async ({
  page,
}) => {
  await installMiddayClock(page)
  await goTo(page, '/tasks')
  await createTask(page, { title: 'Deep work', estimate: '30' })

  await goTo(page, '/focus')
  await page.getByRole('button', { name: /Deep work/ }).click()
  await expect(page.getByRole('timer')).toContainText('25:00')

  await page.getByRole('button', { name: 'Start focus' }).click()
  await expect(page.getByRole('button', { name: 'Pause session' })).toBeVisible()
  await page.clock.fastForward(25 * 60 * 1000 + 500)
  await expect(page.getByRole('button', { name: 'Start focus' })).toBeVisible()

  const sessionsCard = page.locator('section', { hasText: "Today's sessions" })
  await expect(sessionsCard).toContainText('Deep work')
  await expect(sessionsCard).toContainText('25 min')
  await expect(page.getByLabel('Focus summary')).toContainText('25 min')

  await page.reload()
  await expect(page.getByLabel('Focus summary')).toContainText('25 min')
  await expect(page.locator('section', { hasText: "Today's sessions" })).toContainText(
    'Deep work',
  )

  await goTo(page, '/tasks')
  await expect(taskRow(page, 'Deep work')).toContainText('25 min of 30 min focused')
})

test('pauses without counting paused time and saves an early-ended session', async ({
  page,
}) => {
  await installMiddayClock(page)
  await goTo(page, '/focus')
  await page.getByRole('button', { name: 'Start focus' }).click()
  await page.clock.fastForward(60 * 1000)
  await expect(page.getByRole('timer')).toContainText('24:00')

  await page.getByRole('button', { name: 'Pause session' }).click()
  await expect(page.getByRole('button', { name: 'Resume focus' })).toBeVisible()
  await page.clock.fastForward(5 * 60 * 1000)
  await expect(page.getByRole('timer')).toContainText('24:00')

  await page.getByRole('button', { name: 'Resume focus' }).click()
  await page.clock.fastForward(60 * 1000)
  await expect(page.getByRole('timer')).toContainText('23:00')

  await page.getByRole('button', { name: 'Save & end' }).click()
  await expect(page.getByRole('button', { name: 'Start focus' })).toBeVisible()
  const sessionsCard = page.locator('section', { hasText: "Today's sessions" })
  await expect(sessionsCard).toContainText('General focus')
  await expect(sessionsCard).toContainText('2 min')
  await expect(page.getByLabel('Focus summary')).toContainText('2 min')
})

test('records the selected preset and updates weekly stats on Today', async ({ page }) => {
  await installMiddayClock(page)
  await goTo(page, '/focus')
  await page.getByRole('button', { name: '5 min Short break' }).click()
  await expect(page.getByRole('timer')).toContainText('05:00')

  await page.getByRole('button', { name: 'Start focus' }).click()
  await page.clock.fastForward(5 * 60 * 1000 + 500)
  await expect(page.locator('section', { hasText: "Today's sessions" })).toContainText('5 min')

  await goTo(page, '/')
  const summary = page.getByLabel('Weekly summary')
  await expect(summary).toContainText('Focus today')
  await expect(summary).toContainText('5 min')
  await expect(summary).toContainText('Focus this week')
})
