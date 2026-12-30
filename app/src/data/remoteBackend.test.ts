import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import type { FocusSession, Task } from '../domain/types'
import { BackendError, createSupabaseBackend } from './remoteBackend'

const STAMP = '2026-12-23T12:00:00.000Z'

const session: FocusSession = {
  id: 'session-1',
  taskId: 'task-1',
  startedAt: '2026-12-23T09:00:00.000Z',
  endedAt: '2026-12-23T09:25:00.000Z',
  durationSeconds: 1500,
  createdAt: STAMP,
  updatedAt: STAMP,
}

const task: Task = {
  id: 'task-1',
  projectId: null,
  title: 'Write brief',
  details: '',
  dueDate: null,
  plannedFor: null,
  isImportant: false,
  urgencyOverride: null,
  estimateMinutes: null,
  repeatRule: 'none',
  repeatsFrom: null,
  completedAt: null,
  createdAt: STAMP,
  updatedAt: STAMP,
}

interface Recorded {
  table?: string
  operation?: string
  payload?: unknown
  filters?: Record<string, unknown>
  order?: unknown
  rpc?: string
  params?: unknown
}

function createFakeClient(options: {
  result?: { data: unknown; error: { message: string } | null }
  records?: Recorded[]
} = {}) {
  const records = options.records ?? []
  const result = options.result ?? { data: [], error: null }
  let current: Recorded = {}

  function builder() {
    return {
      select(columns: string) {
        current = { ...current, operation: `select:${columns}` }
        return {
          eq(column: string, value: unknown) {
            current.filters = { ...(current.filters ?? {}), [column]: value }
            return {
              order(columnName: string, opts: unknown) {
                current.order = { columnName, opts }
                records.push(current)
                return Promise.resolve(result)
              },
            }
          },
        }
      },
      insert(payload: unknown) {
        records.push({ ...current, operation: 'insert', payload })
        return Promise.resolve(result)
      },
      update(payload: unknown) {
        return {
          eq(column: string, value: unknown) {
            records.push({
              ...current,
              operation: 'update',
              payload,
              filters: { [column]: value },
            })
            return Promise.resolve(result)
          },
        }
      },
      delete() {
        return {
          eq(column: string, value: unknown) {
            records.push({ ...current, operation: 'delete', filters: { [column]: value } })
            return Promise.resolve(result)
          },
        }
      },
    }
  }

  const client = {
    from(table: string) {
      current = { table }
      return builder()
    },
    async rpc(name: string, params: unknown) {
      records.push({ rpc: name, params })
      return result
    },
  }
  return { client: client as unknown as SupabaseClient, records }
}

describe('Supabase backend', () => {
  it('loads and maps all three workspace collections', async () => {
    const taskRow = {
      id: 't1',
      user_id: 'u1',
      project_id: null,
      title: 'Task',
      details: '',
      due_date: null,
      planned_for: null,
      is_important: false,
      urgency_override: null,
      estimate_minutes: null,
      repeat_rule: 'none',
      repeats_from: null,
      completed_at: null,
      created_at: STAMP,
      updated_at: STAMP,
    }
    const { client, records } = createFakeClient({
      result: { data: [], error: null },
    })

    // Supply the task row only for the tasks table via a custom override.
    const fetchMock = vi.fn((table: string) => {
      const data =
        table === 'tasks'
          ? [taskRow]
          : table === 'notes'
            ? [
                {
                  id: 'n1',
                  user_id: 'u1',
                  title: 'Note',
                  body: '',
                  tag: 'Personal',
                  pinned: false,
                  created_at: STAMP,
                  updated_at: STAMP,
                },
              ]
            : table === 'focus_sessions'
              ? [
                  {
                    id: 's1',
                    user_id: 'u1',
                    task_id: 't1',
                    started_at: '2026-12-23T09:00:00.000Z',
                    ended_at: '2026-12-23T09:25:00.000Z',
                    duration_seconds: 1500,
                    created_at: STAMP,
                    updated_at: STAMP,
                  },
                ]
              : [
                  {
                    id: 'p1',
                    user_id: 'u1',
                    name: 'Project',
                    description: '',
                    color: 'blue',
                    archived_at: null,
                    created_at: STAMP,
                    updated_at: STAMP,
                  },
                ]
      return {
        select: () => ({
          eq: () => ({
            order: () => Promise.resolve({ data, error: null }),
          }),
        }),
      }
    })
    const customClient = { ...client, from: fetchMock } as unknown as SupabaseClient
    const backend = createSupabaseBackend(customClient)
    const workspace = await backend.fetchWorkspace('u1')

    expect(workspace.tasks).toHaveLength(1)
    expect(workspace.tasks[0]).toMatchObject({ id: 't1', title: 'Task' })
    expect(workspace.notes[0]).toMatchObject({ id: 'n1', tag: 'Personal' })
    expect(workspace.projects[0]).toMatchObject({ id: 'p1', color: 'blue' })
    expect(workspace.focusSessions[0]).toMatchObject({ id: 's1', taskId: 't1', durationSeconds: 1500 })
    expect(records).toEqual([])
  })

  it('throws a descriptive BackendError when loading fails', async () => {
    const { client } = createFakeClient({
      result: { data: null, error: { message: 'permission denied' } },
    })
    const backend = createSupabaseBackend(client)
    await expect(backend.fetchWorkspace('u1')).rejects.toThrow(BackendError)
    await expect(backend.fetchWorkspace('u1')).rejects.toThrow(/permission denied/)
  })

  it('writes rows using the expected table operations', async () => {
    const { client, records } = createFakeClient()
    const backend = createSupabaseBackend(client)

    await backend.insertTask('u1', task)
    await backend.updateTask({ ...task, title: 'Updated' })
    await backend.deleteTask('task-1')
    await backend.deleteProject('project-1')
    await backend.insertFocusSession('u1', session)

    expect(records).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          table: 'tasks',
          operation: 'insert',
          payload: expect.objectContaining({ id: 'task-1', user_id: 'u1' }),
        }),
        expect.objectContaining({
          table: 'tasks',
          operation: 'update',
          payload: expect.objectContaining({ title: 'Updated' }),
          filters: { id: 'task-1' },
        }),
        expect.objectContaining({
          table: 'tasks',
          operation: 'delete',
          filters: { id: 'task-1' },
        }),
        expect.objectContaining({
          table: 'projects',
          operation: 'delete',
          filters: { id: 'project-1' },
        }),
        expect.objectContaining({
          table: 'focus_sessions',
          operation: 'insert',
          payload: expect.objectContaining({
            id: 'session-1',
            user_id: 'u1',
            task_id: 'task-1',
            duration_seconds: 1500,
          }),
        }),
      ]),
    )
  })

  it('calls the complete_task and replace_workspace RPCs with exact parameters', async () => {
    const { client, records } = createFakeClient()
    const backend = createSupabaseBackend(client)

    await backend.completeTask('task-1', 'task-2', '2026-12-23')
    await backend.replaceWorkspace({ tasks: [task], notes: [], projects: [], focusSessions: [] })

    expect(records).toEqual([
      {
        rpc: 'complete_task',
        params: { p_task_id: 'task-1', p_successor_id: 'task-2', p_today: '2026-12-23' },
      },
      {
        rpc: 'replace_workspace',
        params: { p_payload: { tasks: [task], notes: [], projects: [], focusSessions: [] } },
      },
    ])
  })
})
