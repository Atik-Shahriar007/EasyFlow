import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { resetApp } from './helpers'

async function seedWorkspace(page: Page): Promise<void> {
  await page.evaluate(() => {
    const now = new Date()
    const pad = (value: number) => String(value).padStart(2, '0')
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    const stamp = now.toISOString()
    const data = {
      version: 2,
      tasks: [
        {
          id: 'task-a',
          projectId: 'project-a',
          title: 'Prepare accessibility review',
          details: 'Check focus order and contrast on every screen',
          dueDate: today,
          plannedFor: today,
          isImportant: true,
          urgencyOverride: null,
          estimateMinutes: 30,
          repeatRule: 'weekly',
          repeatsFrom: null,
          completedAt: null,
          createdAt: stamp,
          updatedAt: stamp,
        },
        {
          id: 'task-b',
          projectId: null,
          title: 'Review weekly notes',
          details: '',
          dueDate: null,
          plannedFor: null,
          isImportant: false,
          urgencyOverride: false,
          estimateMinutes: null,
          repeatRule: 'none',
          repeatsFrom: null,
          completedAt: null,
          createdAt: stamp,
          updatedAt: stamp,
        },
      ],
      notes: [
        {
          id: 'note-a',
          title: 'Audit checklist',
          body: 'Keyboard, contrast, zoom, reduced motion, and screen reader labels.',
          tag: 'Study note',
          pinned: true,
          createdAt: stamp,
          updatedAt: stamp,
        },
      ],
      projects: [
        {
          id: 'project-a',
          name: 'Polish pass',
          description: 'Make every screen feel calm and reliable',
          color: 'violet',
          archivedAt: null,
          createdAt: stamp,
          updatedAt: stamp,
        },
      ],
      focusSessions: [
        {
          id: 'session-a',
          taskId: 'task-a',
          startedAt: stamp,
          endedAt: stamp,
          durationSeconds: 900,
          createdAt: stamp,
          updatedAt: stamp,
        },
      ],
    }
    window.localStorage.setItem('easyflow:data', JSON.stringify(data))
  })
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

async function analyzePage(page: Page, label: string): Promise<string[]> {
  // Wait for open/close animations to settle so opacity blending cannot cause
  // transient contrast results while axe is sampling computed styles.
  await page.evaluate(() =>
    Promise.all(
      document.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
    ),
  )
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  return results.violations.map(
    (violation) =>
      `${label}: ${violation.id} (${violation.impact ?? 'unknown'}) — ${violation.help} [${violation.nodes
        .slice(0, 3)
        .map((node) => node.target.join(' '))
        .join(', ')}]`,
  )
}

test('key routes have no WCAG A/AA axe violations in light and dark themes', async ({
  page,
}) => {
  test.setTimeout(90_000)
  await resetApp(page)
  await seedWorkspace(page)

  const routes = [
    '/',
    '/tasks',
    '/notes',
    '/projects',
    '/projects/project-a',
    '/priority',
    '/focus',
    '/settings',
    '/privacy',
  ]
  const failures: string[] = []

  for (const theme of ['light', 'dark'] as const) {
    await page.evaluate((value) => localStorage.setItem('easyflow:theme', value), theme)
    for (const route of routes) {
      await page.goto(route)
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      failures.push(...(await analyzePage(page, `${theme} ${route}`)))
    }
  }

  expect(failures, failures.join('\n')).toEqual([])
})

test('dialogs, the command palette, and the sign-in page pass axe checks', async ({ page }) => {
  await resetApp(page)
  await seedWorkspace(page)
  const failures: string[] = []

  await page.goto('/tasks')
  await page.getByRole('button', { name: /Edit task: Prepare accessibility review/ }).click()
  await expect(page.getByRole('dialog', { name: 'Edit task' })).toBeVisible()
  failures.push(...(await analyzePage(page, 'task dialog')))
  await page.getByRole('dialog', { name: 'Edit task' }).getByRole('button', { name: 'Cancel' }).click()

  for (const theme of ['light', 'dark'] as const) {
    await page.evaluate((value) => localStorage.setItem('easyflow:theme', value), theme)
    await page.goto('/tasks')
    await page.getByRole('button', { name: 'Search and commands' }).click()
    await expect(page.getByRole('dialog', { name: 'Search and commands' })).toBeVisible()
    await page.getByRole('combobox').fill('access')
    failures.push(...(await analyzePage(page, `${theme} command palette`)))
    await page.keyboard.press('Escape')
  }

  await page.goto('/sign-in')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  failures.push(...(await analyzePage(page, 'sign-in')))

  expect(failures, failures.join('\n')).toEqual([])
})
