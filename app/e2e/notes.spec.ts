import { expect, test } from '@playwright/test'
import { goTo, resetApp } from './helpers'

async function createNote(
  page: import('@playwright/test').Page,
  values: { title: string; body: string; tag: string },
) {
  await page.getByRole('button', { name: 'New note' }).click()
  const dialog = page.getByRole('dialog', { name: 'Capture a thought' })
  await dialog.getByLabel('Title').fill(values.title)
  await dialog.getByLabel('Your note').fill(values.body)
  await dialog.getByLabel('Type').selectOption({ label: values.tag })
  await dialog.getByRole('button', { name: 'Save note' }).click()
  await expect(dialog).toBeHidden()
}

test.beforeEach(async ({ page }) => {
  await resetApp(page)
  await goTo(page, '/notes')
})

test('creates, persists, searches, and filters notes', async ({ page }) => {
  await createNote(page, {
    title: 'Lecture notes',
    body: 'Study chapters 4 and 5',
    tag: 'Study note',
  })
  await createNote(page, {
    title: 'Campus route idea',
    body: 'A simple navigation helper',
    tag: 'Project idea',
  })
  await expect(page.getByRole('status').filter({ hasText: 'Note saved.' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('button', { name: 'Edit note: Lecture notes' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit note: Campus route idea' })).toBeVisible()

  await page.getByLabel('Search notes').fill('campus')
  await expect(page.getByText('Showing 1 of 2 notes')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit note: Campus route idea' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit note: Lecture notes' })).toHaveCount(0)
  await page.getByLabel('Search notes').fill('')

  await page.getByRole('button', { name: 'Study note' }).click()
  await expect(page.getByRole('button', { name: 'Edit note: Lecture notes' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit note: Campus route idea' })).toHaveCount(0)
  await page.getByRole('button', { name: 'All notes' }).click()
})

test('pins, edits, sorts, and restores a deleted note', async ({ page }) => {
  await createNote(page, {
    title: 'Lecture notes',
    body: 'Study chapters 4 and 5',
    tag: 'Study note',
  })
  await createNote(page, {
    title: 'Campus route idea',
    body: 'A simple navigation helper',
    tag: 'Project idea',
  })

  const lectureCard = page.locator('article').filter({ hasText: 'Lecture notes' })
  await lectureCard.getByRole('button', { name: 'Pin note: Lecture notes' }).click()
  await expect(
    lectureCard.getByRole('button', { name: 'Unpin note: Lecture notes' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('ul > li article').first()).toContainText('Lecture notes')

  await lectureCard.getByRole('button', { name: 'Edit note: Lecture notes' }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit note' })
  await dialog.getByLabel('Title').fill('Edited lecture')
  await dialog.getByLabel('Your note').fill('Revised study notes')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('button', { name: 'Edit note: Edited lecture' })).toBeVisible()

  const editedCard = page.locator('article').filter({ hasText: 'Edited lecture' })
  await editedCard.getByRole('button', { name: 'Unpin note: Edited lecture' }).click()
  await page.getByLabel('Sort notes').selectOption('title-asc')
  await expect(page.locator('button[aria-label^="Edit note:"]').first()).toContainText(
    'Campus route idea',
  )

  const noteCard = page.locator('article').filter({ hasText: 'Campus route idea' })
  await noteCard.getByRole('button', { name: 'Note actions: Campus route idea' }).click()
  await page.getByRole('menuitem', { name: 'Delete note' }).click()
  await expect(noteCard).toHaveCount(0)
  await page.getByRole('status').getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: 'Edit note: Campus route idea' })).toBeVisible()
})
