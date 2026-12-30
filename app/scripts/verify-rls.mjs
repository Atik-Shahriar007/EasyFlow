// Live Row-Level Security and RPC verification for the EasyFlow Supabase schema.
//
// Run against a Supabase project that has the migrations applied:
//   SUPABASE_URL=... SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... npm run verify:rls
//
// The service-role key is used only to create and clean up two temporary test
// users. Never expose it to the browser bundle or commit it.

import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

// Load local-only env files when present. They are gitignored.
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

if (!url || !anonKey || !serviceKey) {
  console.error(
    'Missing SUPABASE_URL, SUPABASE_ANON_KEY, or SUPABASE_SERVICE_ROLE_KEY environment variables.',
  )
  process.exit(1)
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const emailA = `easyflow-rls-a-${suffix}@example.com`
const emailB = `easyflow-rls-b-${suffix}@example.com`
const passwordA = `Ef-${randomUUID()}`
const passwordB = `Ef-${randomUUID()}`
const now = new Date().toISOString()

let userA = null
let userB = null
const passed = []

function step(name) {
  passed.push(name)
  console.log(`ok - ${name}`)
}

async function createUser(email, password) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  if (error) throw error
  return data.user
}

async function signIn(email, password) {
  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw error
  return { client, session: data.session }
}

function taskRow(overrides) {
  return {
    details: '',
    due_date: null,
    planned_for: null,
    is_important: false,
    urgency_override: null,
    estimate_minutes: null,
    repeat_rule: 'none',
    repeats_from: null,
    completed_at: null,
    created_at: now,
    updated_at: now,
    ...overrides,
  }
}

try {
  userA = await createUser(emailA, passwordA)
  userB = await createUser(emailB, passwordB)
  const { client: clientA } = await signIn(emailA, passwordA)
  const { client: clientB, session: sessionB } = await signIn(emailB, passwordB)

  const { data: profilesA } = await clientA.from('profiles').select('id')
  assert.deepEqual(profilesA.map((row) => row.id), [userA.id])
  const { data: profilesB } = await clientB.from('profiles').select('id')
  assert.deepEqual(profilesB.map((row) => row.id), [userB.id])
  step('profiles are isolated per user')

  const projectAId = randomUUID()
  const taskAId = randomUUID()
  const noteAId = randomUUID()
  const sessionAId = randomUUID()
  let result = await clientA.from('projects').insert({
    id: projectAId,
    user_id: userA.id,
    name: 'A project',
    description: '',
    color: 'violet',
    archived_at: null,
    created_at: now,
    updated_at: now,
  })
  if (result.error) throw result.error
  result = await clientA.from('tasks').insert(
    taskRow({
      id: taskAId,
      user_id: userA.id,
      project_id: projectAId,
      title: 'A recurring task',
      due_date: '2026-12-23',
      is_important: true,
      estimate_minutes: 30,
      repeat_rule: 'weekly',
    }),
  )
  if (result.error) throw result.error
  result = await clientA.from('notes').insert({
    id: noteAId,
    user_id: userA.id,
    title: 'A note',
    body: 'Private',
    tag: 'Personal',
    pinned: false,
    created_at: now,
    updated_at: now,
  })
  if (result.error) throw result.error
  result = await clientA.from('focus_sessions').insert({
    id: sessionAId,
    user_id: userA.id,
    task_id: taskAId,
    started_at: '2026-12-23T09:00:00.000Z',
    ended_at: '2026-12-23T09:25:00.000Z',
    duration_seconds: 1500,
    created_at: now,
    updated_at: now,
  })
  if (result.error) throw result.error
  step('user A can create own records')

  for (const table of ['tasks', 'notes', 'projects', 'focus_sessions']) {
    const { data, error } = await clientB.from(table).select('id')
    if (error) throw error
    assert.equal(data?.length ?? 0, 0, `user B must not read user A ${table}`)
  }
  step('user B cannot read user A rows')

  await clientB.from('tasks').update({ title: 'hacked' }).eq('id', taskAId)
  await clientB.from('tasks').delete().eq('id', taskAId)
  const { data: taskA } = await clientA
    .from('tasks')
    .select('title')
    .eq('id', taskAId)
    .single()
  assert.equal(taskA.title, 'A recurring task')
  step('user B cannot update or delete user A records')

  result = await clientB.from('tasks').insert(
    taskRow({
      id: randomUUID(),
      user_id: userA.id,
      title: 'B trying to write as A',
    }),
  )
  assert.ok(result.error, 'inserting a row owned by another user must fail')
  step('user B cannot insert rows owned by user A')

  result = await clientB.from('tasks').insert(
    taskRow({
      id: randomUUID(),
      user_id: userB.id,
      project_id: projectAId,
      title: 'B linking A project',
    }),
  )
  assert.ok(result.error, 'linking another user project must fail')
  step('cross-user project links are rejected')

  result = await clientB.rpc('complete_task', {
    p_task_id: taskAId,
    p_successor_id: randomUUID(),
    p_today: '2026-12-23',
  })
  assert.ok(result.error, 'user B must not complete user A tasks')
  const { data: aTaskAfterB } = await clientA
    .from('tasks')
    .select('completed_at')
    .eq('id', taskAId)
    .single()
  assert.equal(aTaskAfterB.completed_at, null)
  step('user B cannot complete user A tasks via RPC')

  const successorId = randomUUID()
  result = await clientA.rpc('complete_task', {
    p_task_id: taskAId,
    p_successor_id: successorId,
    p_today: '2026-12-23',
  })
  if (result.error) throw result.error
  const { data: completedA } = await clientA
    .from('tasks')
    .select('completed_at')
    .eq('id', taskAId)
    .single()
  assert.ok(completedA.completed_at)
  let { data: successors } = await clientA
    .from('tasks')
    .select('id, due_date, repeats_from, planned_for, completed_at')
    .eq('repeats_from', taskAId)
  assert.equal(successors.length, 1)
  assert.equal(successors[0].id, successorId)
  assert.equal(successors[0].due_date, '2026-12-30')
  assert.equal(successors[0].planned_for, null)
  assert.equal(successors[0].completed_at, null)

  result = await clientA.rpc('complete_task', {
    p_task_id: taskAId,
    p_successor_id: successorId,
    p_today: '2026-12-23',
  })
  if (result.error) throw result.error
  ;({ data: successors } = await clientA
    .from('tasks')
    .select('id')
    .eq('repeats_from', taskAId))
  assert.equal(successors.length, 1)
  step('complete_task creates one successor and is idempotent')

  const replacementTaskId = randomUUID()
  const replacementSessionId = randomUUID()
  const replacement = {
    tasks: [
      {
        id: replacementTaskId,
        projectId: null,
        title: 'Replacement task',
        details: '',
        dueDate: null,
        plannedFor: null,
        isImportant: false,
        urgencyOverride: null,
        estimateMinutes: null,
        repeatRule: 'none',
        repeatsFrom: null,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    notes: [],
    projects: [],
    focusSessions: [
      {
        id: replacementSessionId,
        taskId: replacementTaskId,
        startedAt: '2026-12-23T10:00:00.000Z',
        endedAt: '2026-12-23T10:30:00.000Z',
        durationSeconds: 1800,
        createdAt: now,
        updatedAt: now,
      },
    ],
  }
  result = await clientB.rpc('replace_workspace', { p_payload: replacement })
  if (result.error) throw result.error
  const { data: aTasksAfter } = await clientA.from('tasks').select('id')
  assert.ok(aTasksAfter.length >= 1, 'replacing B workspace must not delete A data')
  const { data: bTasks } = await clientB.from('tasks').select('id, title')
  assert.equal(bTasks.length, 1)
  assert.equal(bTasks[0].id, replacementTaskId)
  const { data: bSessions } = await clientB
    .from('focus_sessions')
    .select('id, task_id, duration_seconds')
  assert.equal(bSessions.length, 1)
  assert.equal(bSessions[0].id, replacementSessionId)
  assert.equal(bSessions[0].task_id, replacementTaskId)
  assert.equal(bSessions[0].duration_seconds, 1800)
  const { data: aSessionsAfter } = await clientA.from('focus_sessions').select('id')
  assert.deepEqual(aSessionsAfter.map((session) => session.id), [sessionAId])
  step('replace_workspace is scoped to the authenticated user and includes focus sessions')

  const deleteResponse = await fetch(`${url}/functions/v1/delete-account`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sessionB.access_token}`,
      apikey: anonKey,
    },
  })
  assert.equal(deleteResponse.status, 204, 'delete-account Edge Function should return 204')
  const { error: deletedUserError } = await admin.auth.admin.getUserById(userB.id)
  assert.ok(deletedUserError, 'deleted auth user should no longer exist')
  const { data: leftoverTasks, error: leftoverError } = await admin
    .from('tasks')
    .select('id')
    .eq('user_id', userB.id)
  if (leftoverError) throw leftoverError
  assert.equal(leftoverTasks.length, 0, 'deleting the account must cascade project data')
  const { data: aTasksAfterDelete } = await clientA.from('tasks').select('id')
  assert.ok(aTasksAfterDelete.length >= 1, 'deleting user B must not affect user A data')
  step('delete-account Edge Function deletes the account and cascades data')

  console.log(`\nAll ${passed.length} RLS, RPC, and account-lifecycle checks passed.`)
} catch (error) {
  console.error('RLS verification failed:', error)
  process.exitCode = 1
} finally {
  for (const user of [userA, userB]) {
    if (user) {
      await admin.auth.admin.deleteUser(user.id).catch(() => {})
    }
  }
}
