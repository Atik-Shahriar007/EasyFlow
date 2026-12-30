import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { createTask, goTo, localDate, resetApp, taskRow } from './helpers'

async function createNote(page: Page, title: string, body: string) {
  await page.getByRole('button', { name: 'New note' }).click()
  const dialog = page.getByRole('dialog', { name: 'Capture a thought' })
  await dialog.getByLabel('Title').fill(title)
  await dialog.getByLabel('Your note').fill(body)
  await dialog.getByRole('button', { name: 'Save note' }).click()
  await expect(dialog).toBeHidden()
}

async function createProject(page: Page, name: string) {
  await page.getByRole('button', { name: 'New project' }).click()
  const dialog = page.getByRole('dialog', { name: 'Start a project' })
  await dialog.getByLabel('Project name').fill(name)
  await dialog.getByRole('button', { name: 'Create project' }).click()
  await expect(dialog).toBeHidden()
}

test.beforeEach(async ({ page }) => {
  await resetApp(page)
  await goTo(page, '/tasks')
  await createTask(page, { title: 'Backup task', dueDate: localDate(0) })
  await goTo(page, '/notes')
  await createNote(page, 'Backup note', 'Stored in browser')
  await goTo(page, '/projects')
  await createProject(page, 'Backup project')
})

test('exports a versioned backup, erases the workspace, and restores it', async ({
  page,
}) => {
  await goTo(page, '/settings')
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^easyflow-backup-\d{4}-\d{2}-\d{2}\.json$/)
  const backupPath = await download.path()
  const backupText = readFileSync(backupPath, 'utf8')
  const backup = JSON.parse(backupText)
  expect(backup.format).toBe('easyflow-backup')
  expect(backup.version).toBe(3)
  expect(backup.tasks).toHaveLength(1)
  expect(backup.notes).toHaveLength(1)
  expect(backup.projects).toHaveLength(1)

  await page.getByRole('button', { name: 'Erase local workspace' }).click()
  const eraseDialog = page.getByRole('dialog', { name: 'Erase all local data?' })
  await eraseDialog.getByRole('button', { name: 'Erase everything' }).click()
  await expect(eraseDialog).toBeHidden()
  await goTo(page, '/tasks')
  await expect(page.getByText('Your task list is empty')).toBeVisible()

  await goTo(page, '/settings')
  await page.getByLabel('Import backup file').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(backupText),
  })
  const importDialog = page.getByRole('dialog', { name: 'Replace workspace with backup?' })
  await expect(importDialog).toContainText('1 task, 1 note, 1 project, and 0 focus sessions')
  await importDialog.getByRole('button', { name: 'Replace workspace' }).click()
  await expect(importDialog).toBeHidden()
  await expect(page.getByRole('status').filter({ hasText: 'Backup imported.' })).toBeVisible()

  await goTo(page, '/tasks')
  await expect(taskRow(page, 'Backup task')).toBeVisible()
  await goTo(page, '/projects')
  await expect(page.getByRole('link', { name: 'Backup project' })).toBeVisible()
})

test('rejects invalid backup files without changing data', async ({ page }) => {
  await goTo(page, '/settings')
  await page.getByLabel('Import backup file').setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{ not valid json'),
  })
  await expect(
    page.getByRole('alert').filter({ hasText: 'not a valid EasyFlow backup' }),
  ).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await goTo(page, '/tasks')
  await expect(taskRow(page, 'Backup task')).toBeVisible()
})

test('migrates a version 1 prototype backup', async ({ page }) => {
  const today = localDate(0)
  const legacy = {
    format: 'easyflow-backup',
    version: 1,
    exportedAt: '2026-12-16T03:00:00.000Z',
    tasks: [
      {
        id: 't1',
        title: 'Legacy task',
        date: today,
        priority: 'High',
        project: 'Legacy project',
        done: false,
        quadrant: 'important',
        repeat: 'Weekly',
      },
    ],
    notes: [{ id: 'n1', title: 'Legacy note', body: 'From prototype', tag: 'Personal' }],
    projects: [{ name: 'Legacy project', description: 'Older data', color: 'green' }],
  }

  await goTo(page, '/settings')
  await page.getByLabel('Import backup file').setInputFiles({
    name: 'easyflow-legacy.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(legacy)),
  })
  const dialog = page.getByRole('dialog', { name: 'Replace workspace with backup?' })
  await dialog.getByRole('button', { name: 'Replace workspace' }).click()
  await expect(dialog).toBeHidden()

  await goTo(page, '/priority')
  await expect(
    page.getByRole('region', { name: 'Schedule' }).getByRole('button', { name: 'Edit task: Legacy task' }),
  ).toBeVisible()

  await goTo(page, '/projects')
  await expect(page.getByRole('link', { name: 'Legacy project' })).toBeVisible()

  await goTo(page, '/notes')
  await expect(page.getByRole('button', { name: 'Edit note: Legacy note' })).toBeVisible()
})
