// Live browser verification of EasyFlow cloud sync against Supabase.
//
// Requires app/.env.local (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) and a
// service-role key for creating/cleaning up a temporary test user:
//   SUPABASE_SERVICE_ROLE_KEY=... npm run verify:cloud
//
// Starts a local Vite dev server, injects a real authenticated session into a
// headless Chromium context, and checks cloud load, optimistic creation,
// server persistence, reload persistence, sign-out cache clearing, and reload
// after a fresh sign-in. The temporary user is deleted afterwards.

import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'

const appDir = fileURLToPath(new URL('..', import.meta.url))
for (const file of ['.env.rls.local', '.env.local']) {
  const path = resolve(appDir, file)
  if (existsSync(path) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(path)
  }
}

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
const anonKey = process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const appUrl = (process.env.EASYFLOW_APP_URL ?? 'http://127.0.0.1:5173').replace(/\/$/, '')
const localServer = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(appUrl)

if (!url || !anonKey || !serviceKey) {
  console.error('Missing Supabase URL, anon key, or SUPABASE_SERVICE_ROLE_KEY.')
  process.exit(1)
}

const projectRef = new URL(url).hostname.split('.')[0]
const sessionKey = `sb-${projectRef}-auth-token`
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const email = `easyflow-cloud-${suffix}@example.com`
const password = `Ef-${randomUUID()}`
const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

async function passwordSession() {
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!response.ok) {
    throw new Error(`Password sign-in failed: ${response.status} ${await response.text()}`)
  }
  const session = await response.json()
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_in: session.expires_in,
    expires_at: session.expires_at ?? Math.floor(Date.now() / 1000) + (session.expires_in ?? 3600),
    token_type: session.token_type ?? 'bearer',
    user: session.user,
  }
}

async function waitForServer(target, timeoutMs = 30000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(target)
      if (response.ok) return
    } catch {
      // Server not ready yet.
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 300))
  }
  throw new Error(`Dev server did not start at ${target}`)
}

let server = null
let browser = null
let userId = null
const passed = []

function step(name) {
  passed.push(name)
  console.log(`ok - ${name}`)
}

async function injectSession(context, session) {
  await context.addInitScript(
    ({ key, value }) => {
      window.localStorage.setItem(key, JSON.stringify(value))
    },
    { key: sessionKey, value: session },
  )
}

try {
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  if (createError) throw createError
  userId = created.user.id

  if (localServer) {
    const viteBin = resolve(appDir, 'node_modules', 'vite', 'bin', 'vite.js')
    server = spawn(
      process.execPath,
      [viteBin, '--host', '127.0.0.1', '--port', '5173', '--strictPort'],
      { cwd: appDir, stdio: 'ignore' },
    )
  }
  await waitForServer(appUrl)

  browser = await chromium.launch()
  const context = await browser.newContext()
  const session = await passwordSession()
  await injectSession(context, session)
  const page = await context.newPage()
  await page.goto(appUrl, { waitUntil: 'networkidle' })

  await page.getByRole('heading', { level: 1, name: 'Today' }).waitFor()
  await page.getByText('Synced', { exact: true }).waitFor()
  await page.getByRole('link', { name: `Account: ${email}` }).waitFor()
  step('authenticated session loads the synced cloud workspace')

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Tasks' }).click()
  await page.getByRole('heading', { level: 1, name: 'Tasks' }).waitFor()
  await page.getByRole('button', { name: 'New task' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add a task' })
  await dialog.getByLabel('Title').fill('Cloud sync task')
  await dialog.getByRole('button', { name: 'Add task' }).click()
  await dialog.waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: 'Edit task: Cloud sync task' }).waitFor()
  await page.getByText('Synced', { exact: true }).waitFor()

  await page.waitForFunction(async ({ key }) => {
    const raw = window.localStorage.getItem(key)
    return Boolean(raw)
  }, { key: sessionKey })

  // Wait for optimistic invalidation/refetch to finish, then verify server row.
  let serverTitle = null
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const { data, error } = await admin
      .from('tasks')
      .select('title')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
    if (error) throw error
    if (data.length > 0) {
      serverTitle = data[0].title
      break
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 250))
  }
  assert.equal(serverTitle, 'Cloud sync task')
  step('task created in the browser is persisted to Supabase')

  await page.reload({ waitUntil: 'networkidle' })
  await page.getByRole('link', { name: `Account: ${email}` }).waitFor()
  await page.getByRole('button', { name: 'Edit task: Cloud sync task' }).waitFor()
  step('cloud task survives a full page reload')

  await page.getByRole('link', { name: 'Data and settings' }).click()
  await page.getByRole('heading', { level: 1, name: 'Settings' }).waitFor()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('link', { name: 'Sign in' }).waitFor()
  await page.waitForFunction(() => window.localStorage.getItem('easyflow:query-cache') === null)
  step('sign-out clears cached workspace data and returns to local mode')

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Tasks' }).click()
  await page.getByRole('heading', { level: 1, name: 'Tasks' }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Edit task: Cloud sync task' }).count(), 0)
  step('local workspace stays separate from the signed-out cloud workspace')

  // Fresh sign-in (new session) restores the cloud workspace.
  const freshSession = await passwordSession()
  const secondContext = await browser.newContext()
  await injectSession(secondContext, freshSession)
  const secondPage = await secondContext.newPage()
  await secondPage.goto(`${appUrl}/tasks`, { waitUntil: 'networkidle' })
  await secondPage.getByRole('button', { name: 'Edit task: Cloud sync task' }).waitFor()
  await secondPage.getByText('Synced', { exact: true }).waitFor()
  step('fresh sign-in restores the cloud workspace across sessions')

  async function waitForCount(table, expected) {
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const { data, error } = await admin.from(table).select('id').eq('user_id', userId)
      if (error) throw error
      if ((data?.length ?? 0) === expected) return data
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 250))
    }
    throw new Error(`Timed out waiting for ${expected} rows in ${table}`)
  }

  // Focus session logging + backup/restore drill against production.
  const nowDate = new Date()
  const midday = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate(), 10, 0, 0)
  await secondPage.clock.install({ time: midday })
  await secondPage.goto(`${appUrl}/focus`, { waitUntil: 'networkidle' })
  await secondPage.getByRole('heading', { level: 1, name: 'Focus' }).waitFor()
  await secondPage.getByRole('button', { name: /Cloud sync task/ }).click()
  await secondPage.getByRole('button', { name: '5 min Short break' }).click()
  await secondPage.getByRole('button', { name: 'Start focus' }).click()
  await secondPage.clock.fastForward(5 * 60 * 1000 + 500)
  await secondPage.getByRole('button', { name: 'Start focus' }).waitFor()
  await waitForCount('focus_sessions', 1)
  step('focus session is logged to Supabase')

  await secondPage.goto(`${appUrl}/notes`, { waitUntil: 'networkidle' })
  await secondPage.getByRole('heading', { level: 1, name: 'Notes' }).waitFor()
  await secondPage.getByRole('button', { name: 'New note' }).click()
  const noteDialog = secondPage.getByRole('dialog', { name: 'Capture a thought' })
  await noteDialog.getByLabel('Title').fill('Drill note')
  await noteDialog.getByLabel('Your note').fill('Backup and restore drill')
  await noteDialog.getByRole('button', { name: 'Save note' }).click()
  await noteDialog.waitFor({ state: 'hidden' })
  await waitForCount('notes', 1)

  await secondPage.goto(`${appUrl}/projects`, { waitUntil: 'networkidle' })
  await secondPage.getByRole('heading', { level: 1, name: 'Projects' }).waitFor()
  await secondPage.getByRole('button', { name: 'New project' }).click()
  const projectDialog = secondPage.getByRole('dialog', { name: 'Start a project' })
  await projectDialog.getByLabel('Project name').fill('Drill project')
  await projectDialog.getByRole('button', { name: 'Create project' }).click()
  await projectDialog.waitFor({ state: 'hidden' })
  await waitForCount('projects', 1)

  await secondPage.goto(`${appUrl}/settings`, { waitUntil: 'networkidle' })
  await secondPage.getByRole('heading', { level: 1, name: 'Settings' }).waitFor()
  const downloadPromise = secondPage.waitForEvent('download')
  await secondPage.getByRole('button', { name: 'Export backup' }).click()
  const download = await downloadPromise
  const backupPath = await download.path()
  const backupText = readFileSync(backupPath, 'utf8')
  const backup = JSON.parse(backupText)
  assert.equal(backup.format, 'easyflow-backup')
  assert.equal(backup.version, 3)
  assert.ok(backup.tasks.some((task) => task.title === 'Cloud sync task'))
  assert.ok(backup.notes.some((note) => note.title === 'Drill note'))
  assert.ok(backup.projects.some((project) => project.name === 'Drill project'))
  assert.equal(backup.focusSessions.length, 1)
  step('backup export contains synced tasks, notes, projects, and focus session (format v3)')

  await secondPage.getByRole('button', { name: 'Erase workspace data' }).click()
  const eraseDialog = secondPage.getByRole('dialog', { name: 'Erase workspace data?' })
  await eraseDialog.getByRole('button', { name: 'Erase workspace' }).click()
  await eraseDialog.waitFor({ state: 'hidden' })
  await waitForCount('tasks', 0)
  await waitForCount('notes', 0)
  await waitForCount('projects', 0)
  await waitForCount('focus_sessions', 0)
  step('erasing the account workspace removes tasks, notes, projects, and focus sessions')

  await secondPage.getByLabel('Import backup file').setInputFiles({
    name: 'easyflow-backup-drill.json',
    mimeType: 'application/json',
    buffer: Buffer.from(backupText),
  })
  const importDialog = secondPage.getByRole('dialog', { name: 'Replace workspace with backup?' })
  await importDialog.getByRole('button', { name: 'Replace workspace' }).click()
  await importDialog.waitFor({ state: 'hidden' })
  const restoredTasks = await waitForCount('tasks', 1)
  assert.equal(restoredTasks.length, 1)
  await waitForCount('notes', 1)
  await waitForCount('projects', 1)
  await waitForCount('focus_sessions', 1)

  await secondPage.goto(`${appUrl}/tasks`, { waitUntil: 'networkidle' })
  await secondPage.getByRole('button', { name: 'Edit task: Cloud sync task' }).waitFor()
  await secondPage.goto(`${appUrl}/notes`, { waitUntil: 'networkidle' })
  await secondPage.getByRole('button', { name: 'Edit note: Drill note' }).waitFor()
  await secondPage.goto(`${appUrl}/projects`, { waitUntil: 'networkidle' })
  await secondPage.getByRole('link', { name: 'Drill project' }).waitFor()
  step('importing the backup restores tasks, notes, projects, and focus session to Supabase')

  console.log(`\nAll ${passed.length} live cloud checks passed.`)
} catch (error) {
  console.error('Live cloud verification failed:', error)
  process.exitCode = 1
} finally {
  if (browser) await browser.close().catch(() => {})
  if (server) {
    if (process.platform === 'win32' && server.pid) {
      spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' })
    } else {
      server.kill('SIGTERM')
    }
  }
  if (userId) {
    await admin.auth.admin.deleteUser(userId).catch(() => {})
  }
}
