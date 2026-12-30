import { expect, test } from '@playwright/test'
import { goTo, resetApp } from './helpers'

test.beforeEach(async ({ page }) => {
  await resetApp(page)
})

test('switches between light, dark, and system themes and persists the choice', async ({
  page,
}) => {
  await goTo(page, '/settings')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  await page.getByRole('button', { name: 'Dark' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
    .toBe('rgb(19, 18, 24)')
  expect(await page.evaluate(() => localStorage.getItem('easyflow:theme'))).toBe('dark')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
    .toBe('rgb(19, 18, 24)')

  await page.getByRole('button', { name: 'Light' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
    .toBe('rgb(247, 247, 245)')

  await page.getByRole('button', { name: 'System' }).click()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('respects reduced motion preferences and reflows at narrow widths in dark mode', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: 'Search and commands' }).focus()
  const transitionDuration = await page.evaluate(() => {
    const element = document.querySelector('button')
    return element ? getComputedStyle(element).transitionDuration : ''
  })
  const durations = transitionDuration.split(',').map((part) => parseFloat(part))
  expect(durations.every((value) => Number.isNaN(value) || value <= 0.001)).toBe(true)

  await page.evaluate(() => localStorage.setItem('easyflow:theme', 'dark'))
  await page.setViewportSize({ width: 320, height: 700 })
  const routes = ['/', '/tasks', '/notes', '/projects', '/priority', '/focus', '/settings']
  for (const route of routes) {
    await page.goto(route)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    const noOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    )
    expect(noOverflow, `horizontal overflow at 320px on ${route}`).toBe(true)
  }

  // Equivalent to 200% browser zoom from a 1280px desktop viewport.
  await page.setViewportSize({ width: 640, height: 800 })
  await page.goto('/tasks')
  const noZoomOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )
  expect(noZoomOverflow).toBe(true)
})
