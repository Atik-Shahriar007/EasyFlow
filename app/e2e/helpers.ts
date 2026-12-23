import { expect, type Page } from '@playwright/test'

export function localDate(offsetDays = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export async function resetApp(page: Page): Promise<void> {
  await page.goto('/')
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

export async function goTo(page: Page, path: string): Promise<void> {
  await page.goto(path)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}

export async function createTask(
  page: Page,
  values: {
    title: string
    details?: string
    dueDate?: string
    plannedFor?: string
    important?: boolean
    urgency?: 'auto' | 'urgent' | 'not-urgent'
    estimate?: string
    project?: string
    repeat?: 'none' | 'weekly' | 'monthly'
  },
): Promise<void> {
  await page.getByRole('button', { name: 'New task' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add a task' })
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('Title').fill(values.title)
  if (values.details) await dialog.getByLabel('Details').fill(values.details)
  if (values.dueDate) await dialog.getByLabel('Due date').fill(values.dueDate)
  if (values.plannedFor) await dialog.getByLabel('Work on this day').fill(values.plannedFor)
  if (values.important) await dialog.getByLabel('Important').check()
  if (values.urgency) await dialog.getByLabel('Urgency').selectOption(values.urgency)
  if (values.estimate) await dialog.getByLabel('Estimate (minutes)').fill(values.estimate)
  if (values.project) await dialog.getByLabel('Project').selectOption({ label: values.project })
  if (values.repeat) await dialog.getByLabel('Repeat').selectOption(values.repeat)
  await dialog.getByRole('button', { name: 'Add task' }).click()
  await expect(dialog).toBeHidden()
}

export function taskRow(page: Page, title: string) {
  return page.locator('li').filter({ hasText: title })
}
