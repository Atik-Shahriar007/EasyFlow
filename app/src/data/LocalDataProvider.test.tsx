import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import type { TaskDraft } from '../domain/validation'
import { createSnapshot } from '../domain/backup'
import { useData } from './data-context'
import { LocalDataProvider } from './LocalDataProvider'
import { DATA_KEY, type StorageLike } from './localStore'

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

function createClock(start = Date.parse('2026-12-23T09:00:00.000Z')) {
  let tick = 0
  return () => new Date(start + tick++ * 60_000).toISOString()
}

function makeWrapper(storage: StorageLike, now = createClock()) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <LocalDataProvider storage={storage} now={now}>
        {children}
      </LocalDataProvider>
    )
  }
}

const baseDraft: TaskDraft = {
  title: 'Write the brief',
  details: '',
  dueDate: '2026-12-24',
  plannedFor: null,
  isImportant: false,
  urgencyOverride: null,
  estimateMinutes: null,
  repeatRule: 'none',
  projectId: null,
}

describe('DataProvider persistence', () => {
  it('saves tasks locally and reloads them in a new provider', () => {
    const storage = createMemoryStorage()
    const first = renderHook(() => useData(), { wrapper: makeWrapper(storage) })

    let createdId = ''
    act(() => {
      createdId = first.result.current.createTask({ ...baseDraft, title: '  Write the brief  ' }).id
    })

    expect(first.result.current.tasks).toHaveLength(1)
    expect(first.result.current.tasks[0]).toMatchObject({
      id: createdId,
      title: 'Write the brief',
      createdAt: '2026-12-23T09:00:00.000Z',
    })
    expect(storage.values.get(DATA_KEY)).toContain('Write the brief')
    first.unmount()

    const second = renderHook(() => useData(), { wrapper: makeWrapper(storage) })
    expect(second.result.current.tasks).toHaveLength(1)
    expect(second.result.current.tasks[0]?.id).toBe(createdId)
  })

  it('surfaces corrupt storage as a dismissible warning and starts empty', () => {
    const storage = createMemoryStorage({ [DATA_KEY]: '{bad json' })
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(storage) })

    expect(result.current.tasks).toEqual([])
    expect(result.current.warning).toMatch(/could not be read/i)
    expect(result.current.storageStatus).toBe('ok')

    act(() => {
      result.current.dismissWarning()
    })
    expect(result.current.warning).toBeNull()
  })

  it('reports storage write failures without losing in-memory data', () => {
    const failing: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
      removeItem: () => {},
    }
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(failing) })

    expect(result.current.storageStatus).toBe('error')
    expect(result.current.storageError).toBe('QuotaExceededError')

    act(() => {
      result.current.createTask(baseDraft)
    })
    expect(result.current.tasks).toHaveLength(1)
    expect(result.current.storageStatus).toBe('error')
  })
})

describe('task actions', () => {
  it('completes recurring tasks with exactly one successor occurrence', () => {
    const storage = createMemoryStorage()
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(storage) })

    let taskId = ''
    act(() => {
      taskId = result.current.createTask({
        ...baseDraft,
        dueDate: '2026-12-23',
        repeatRule: 'weekly',
      }).id
    })

    act(() => {
      result.current.toggleTaskComplete(taskId)
    })
    const completed = result.current.tasks.find((task) => task.id === taskId)
    const successors = result.current.tasks.filter((task) => task.repeatsFrom === taskId)
    expect(completed?.completedAt).not.toBeNull()
    expect(successors).toHaveLength(1)
    expect(successors[0]).toMatchObject({
      title: 'Write the brief',
      dueDate: '2026-12-30',
      plannedFor: null,
      completedAt: null,
      repeatRule: 'weekly',
    })

    // Un-complete and complete again: the successor must not be duplicated.
    act(() => {
      result.current.toggleTaskComplete(taskId)
    })
    act(() => {
      result.current.toggleTaskComplete(taskId)
    })
    expect(result.current.tasks.filter((task) => task.repeatsFrom === taskId)).toHaveLength(1)
    expect(result.current.tasks).toHaveLength(2)
  })

  it('supports editing, planning, importance, urgency override, and skipping recurrence', () => {
    const storage = createMemoryStorage()
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(storage) })

    let taskId = ''
    act(() => {
      taskId = result.current.createTask({
        ...baseDraft,
        dueDate: '2026-12-23',
        repeatRule: 'weekly',
      }).id
    })

    act(() => {
      result.current.setTaskImportant(taskId, true)
      result.current.setTaskUrgencyOverride(taskId, false)
      result.current.setTaskPlannedFor(taskId, '2026-12-23')
    })
    expect(result.current.tasks[0]).toMatchObject({
      isImportant: true,
      urgencyOverride: false,
      plannedFor: '2026-12-23',
    })

    act(() => {
      result.current.updateTask(taskId, {
        ...baseDraft,
        title: 'Updated title',
        details: '  Extra detail  ',
        estimateMinutes: 45,
        dueDate: '2026-12-23',
        repeatRule: 'weekly',
      })
    })
    expect(result.current.tasks[0]).toMatchObject({
      title: 'Updated title',
      details: 'Extra detail',
      estimateMinutes: 45,
    })

    act(() => {
      result.current.skipTaskOccurrence(taskId)
    })
    expect(result.current.tasks[0]).toMatchObject({
      dueDate: '2026-12-30',
      plannedFor: null,
    })
  })

  it('deletes and restores tasks without duplicates', () => {
    const storage = createMemoryStorage()
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(storage) })

    let taskId = ''
    act(() => {
      taskId = result.current.createTask(baseDraft).id
    })
    const task = result.current.tasks.find((candidate) => candidate.id === taskId)
    expect(task).toBeDefined()
    act(() => {
      result.current.deleteTask(taskId)
    })
    expect(result.current.tasks).toHaveLength(0)

    act(() => {
      result.current.restoreTask(task!)
      result.current.restoreTask(task!)
    })
    expect(result.current.tasks).toHaveLength(1)
  })
})

describe('notes and projects', () => {
  it('creates, updates, pins, deletes, and restores notes', () => {
    const storage = createMemoryStorage()
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(storage) })

    let noteId = ''
    act(() => {
      noteId = result.current.createNote({ title: 'Idea', body: 'Body', tag: 'Quick note' }).id
    })
    const created = result.current.notes[0]
    expect(created?.updatedAt).toBe('2026-12-23T09:00:00.000Z')

    act(() => {
      result.current.updateNote(noteId, { title: 'Idea v2', body: 'Body', tag: 'Project idea' })
    })
    const updated = result.current.notes[0]
    expect(updated).toMatchObject({ title: 'Idea v2', tag: 'Project idea' })
    expect(updated?.updatedAt).not.toBe(created?.updatedAt)

    act(() => {
      result.current.toggleNotePin(noteId)
    })
    expect(result.current.notes[0]?.pinned).toBe(true)
    expect(result.current.notes[0]?.updatedAt).toBe(updated?.updatedAt)

    act(() => {
      result.current.deleteNote(noteId)
    })
    expect(result.current.notes).toHaveLength(0)

    act(() => {
      result.current.restoreNote(created!)
    })
    expect(result.current.notes).toHaveLength(1)
  })

  it('keeps tasks when their project is deleted and validates project links', () => {
    const storage = createMemoryStorage()
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(storage) })

    let projectId = ''
    act(() => {
      projectId = result.current.createProject({
        name: 'Semester 4',
        description: 'Coursework',
        color: 'green',
      }).id
    })
    act(() => {
      result.current.createTask({ ...baseDraft, projectId })
    })
    expect(result.current.tasks[0]?.projectId).toBe(projectId)

    act(() => {
      result.current.setProjectArchived(projectId, true)
    })
    expect(result.current.projects[0]?.archivedAt).not.toBeNull()

    act(() => {
      result.current.updateProject(projectId, {
        name: 'Semester 4 revised',
        description: '',
        color: 'blue',
      })
    })
    expect(result.current.projects[0]).toMatchObject({ name: 'Semester 4 revised', color: 'blue' })

    act(() => {
      result.current.deleteProject(projectId)
    })
    expect(result.current.projects).toHaveLength(0)
    expect(result.current.tasks).toHaveLength(1)
    expect(result.current.tasks[0]?.projectId).toBeNull()
  })

  it('adds focus sessions and can stop a recurring task', () => {
    const storage = createMemoryStorage()
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(storage) })

    let taskId = ''
    act(() => {
      taskId = result.current.createTask({
        ...baseDraft,
        repeatRule: 'weekly',
        estimateMinutes: 30,
      }).id
    })
    act(() => {
      result.current.addFocusSession({
        taskId,
        startedAt: '2026-12-23T09:00:00.000Z',
        endedAt: '2026-12-23T09:25:00.000Z',
        durationSeconds: 1500,
      })
    })
    expect(result.current.focusSessions).toHaveLength(1)
    expect(result.current.focusSessions[0]).toMatchObject({ taskId, durationSeconds: 1500 })

    act(() => {
      result.current.setTaskRepeatRule(taskId, 'none')
    })
    expect(result.current.tasks[0]?.repeatRule).toBe('none')

    act(() => {
      result.current.deleteTask(taskId)
    })
    expect(result.current.focusSessions[0]?.taskId).toBeNull()
  })

  it('replaces all data when importing a backup', () => {
    const storage = createMemoryStorage()
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(storage) })

    const snapshot = createSnapshot(
      {
        tasks: [],
        focusSessions: [],
        notes: [
          {
            id: 'imported-note',
            title: 'Imported',
            body: 'From backup',
            tag: 'Personal',
            pinned: false,
            createdAt: '2026-12-20T09:00:00.000Z',
            updatedAt: '2026-12-20T09:00:00.000Z',
          },
        ],
        projects: [],
      },
      '2026-12-23T09:00:00.000Z',
    )

    act(() => {
      result.current.replaceAll({
        tasks: snapshot.tasks,
        notes: snapshot.notes,
        projects: snapshot.projects,
        focusSessions: snapshot.focusSessions,
      })
    })
    expect(result.current.notes).toEqual(snapshot.notes)
  })
})
