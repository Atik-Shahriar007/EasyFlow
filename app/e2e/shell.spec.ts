import { expect, test } from '@playwright/test'
import { resetApp } from './helpers'

test.beforeEach(async ({ page }) => {
  await resetApp(page)
})

test('navigates across all sections and reports local save status', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  await expect(page.getByText('Saved locally')).toBeVisible()

  const sections: [string, string][] = [
    ['Tasks', 'Tasks'],
    ['Notes', 'Notes'],
    ['Projects', 'Projects'],
    ['Priority', 'Priority'],
    ['Focus', 'Focus'],
    ['Today', 'Today'],
  ]

  for (const [linkName, heading] of sections) {
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: linkName }).click()
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
  }

  await page.getByRole('link', { name: 'Data and settings' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
})

test('shows a not-found page for unknown addresses and returns home', async ({ page }) => {
  await page.goto('/does-not-exist')
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to Today' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
})

test('keeps the mobile layout usable without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()

  const noOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )
  expect(noOverflow).toBe(true)

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Tasks' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Tasks' })).toBeVisible()

  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/notes')
  await expect(page.getByRole('heading', { level: 1, name: 'Notes' })).toBeVisible()
  const noNarrowOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )
  expect(noNarrowOverflow).toBe(true)
})
