import { describe, expect, it } from 'vitest'
import type { FocusSession, Note, Task } from '../domain/types'
import {
  CORRUPT_KEY_PREFIX,
  DATA_KEY,
  LOCAL_SCHEMA_VERSION,
  loadLocalData,
  saveLocalData,
  type StorageLike,
} from './localStore'

const STAMP = '2026-12-23T12:00:00.000Z'

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & {
  values: Map<string, string>
} {
  const values = new Map(Object.entries(initial))
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
    removeItem: (key) => {
      values.delete(key)
    },
  }
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    projectId: null,
    title: 'Task',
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
    ...overrides,
  }
}

function makeNote(): Note {
  return {
    id: 'note-1',
    title: 'Note',
    body: 'Body',
    tag: 'Quick note',
    pinned: false,
    createdAt: STAMP,
    updatedAt: STAMP,
  }
}

function makeSession(taskId: string | null = null): FocusSession {
  return {
    id: 'session-1',
    taskId,
    startedAt: '2026-12-23T09:00:00.000Z',
    endedAt: '2026-12-23T09:25:00.000Z',
    durationSeconds: 1500,
    createdAt: STAMP,
    updatedAt: STAMP,
  }
}

const emptyLists = { tasks: [], notes: [], projects: [], focusSessions: [] }

describe('local data store', () => {
  it('returns empty data when nothing is stored', () => {
    const storage = createMemoryStorage()
    expect(loadLocalData(storage)).toEqual({
      data: emptyLists,
      status: 'empty',
      warning: null,
    })
  })

  it('round-trips a valid envelope including focus sessions', () => {
    const storage = createMemoryStorage()
    const data = {
      tasks: [makeTask()],
      notes: [makeNote()],
      projects: [],
      focusSessions: [makeSession('task-1')],
    }
    expect(saveLocalData(data, storage)).toEqual({ ok: true, error: null })
    expect(JSON.parse(storage.values.get(DATA_KEY)!).version).toBe(LOCAL_SCHEMA_VERSION)
    expect(loadLocalData(storage)).toEqual({ data, status: 'ok', warning: null })
  })

  it('migrates a version 1 local envelope by adding focus sessions', () => {
    const storage = createMemoryStorage({
      [DATA_KEY]: JSON.stringify({
        version: 1,
        tasks: [makeTask()],
        notes: [makeNote()],
        projects: [],
      }),
    })
    const result = loadLocalData(storage)
    expect(result.status).toBe('migrated')
    expect(result.data.tasks).toHaveLength(1)
    expect(result.data.notes).toHaveLength(1)
    expect(result.data.focusSessions).toEqual([])

    expect(saveLocalData(result.data, storage)).toEqual({ ok: true, error: null })
    expect(JSON.parse(storage.values.get(DATA_KEY)!).version).toBe(2)
  })

  it('recovers from corrupt JSON, starts empty, and keeps a recovery copy', () => {
    const storage = createMemoryStorage({ [DATA_KEY]: '{not json' })
    const result = loadLocalData(storage)

    expect(result.status).toBe('recovered')
    expect(result.warning).toMatch(/could not be read/i)
    expect(result.data).toEqual(emptyLists)

    const corruptKeys = [...storage.values.keys()].filter((key) =>
      key.startsWith(CORRUPT_KEY_PREFIX),
    )
    expect(corruptKeys).toHaveLength(1)
    expect(storage.values.get(corruptKeys[0]!)).toBe('{not json')
  })

  it('recovers from structurally invalid data and dangling links', () => {
    const badSchema = createMemoryStorage({ [DATA_KEY]: JSON.stringify({ version: 1, tasks: 'nope' }) })
    expect(loadLocalData(badSchema).status).toBe('recovered')

    const dangling = createMemoryStorage({
      [DATA_KEY]: JSON.stringify({
        version: LOCAL_SCHEMA_VERSION,
        tasks: [makeTask({ projectId: 'missing' })],
        notes: [],
        projects: [],
        focusSessions: [],
      }),
    })
    expect(loadLocalData(dangling).status).toBe('recovered')

    const danglingSession = createMemoryStorage({
      [DATA_KEY]: JSON.stringify({
        version: LOCAL_SCHEMA_VERSION,
        tasks: [],
        notes: [],
        projects: [],
        focusSessions: [makeSession('missing-task')],
      }),
    })
    expect(loadLocalData(danglingSession).status).toBe('recovered')
  })

  it('does not overwrite data written by a newer schema version', () => {
    const raw = JSON.stringify({
      version: LOCAL_SCHEMA_VERSION + 1,
      tasks: [],
      notes: [],
      projects: [],
      focusSessions: [],
    })
    const storage = createMemoryStorage({ [DATA_KEY]: raw })
    const result = loadLocalData(storage)
    expect(result.status).toBe('recovered')
    expect(storage.values.get(DATA_KEY)).toBe(raw)
  })

  it('reports unavailable storage when reading or writing fails', () => {
    const throwing: StorageLike = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {},
    }
    expect(loadLocalData(throwing).status).toBe('unavailable')
    expect(loadLocalData(null).status).toBe('unavailable')
    expect(saveLocalData(emptyLists, throwing)).toEqual({
      ok: false,
      error: 'blocked',
    })
  })

  it('reports quota errors from setItem without throwing', () => {
    const quota: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
      removeItem: () => {},
    }
    expect(saveLocalData(emptyLists, quota)).toEqual({
      ok: false,
      error: 'QuotaExceededError',
    })
  })
})
