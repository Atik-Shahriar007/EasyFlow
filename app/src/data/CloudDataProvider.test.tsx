import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  buildRecurringSuccessor,
  hasSpawnedSuccessor,
  nextTaskDueDate,
} from '../domain/tasks'
import type { BackupLists, FocusSession, Note, Project, Task } from '../domain/types'
import type { NoteDraft, ProjectDraft, TaskDraft } from '../domain/validation'
import { ToastProvider } from '../ui/Toast'
import { CloudDataProvider } from './CloudDataProvider'
import { useData } from './data-context'
import { BackendError, type WorkspaceBackend } from './remoteBackend'

const SERVER_NOW = '2026-12-23T12:00:00.000Z'

function empty(): BackupLists {
  return { tasks: [], notes: [], projects: [], focusSessions: [] }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

class FakeBackend implements WorkspaceBackend {
  state: BackupLists
  calls: string[] = []
  lastComplete: { taskId: string; successorId: string | null; today: string } | null = null
  failNext = false
  fetchCount = 0

  constructor(initial: BackupLists = empty()) {
    this.state = clone(initial)
  }

  private maybeFail(action: string): void {
    if (this.failNext) {
      this.failNext = false
      throw new BackendError(`${action} failed`)
    }
  }

  async fetchWorkspace(): Promise<BackupLists> {
    this.calls.push('fetchWorkspace')
    this.fetchCount += 1
    this.maybeFail('fetchWorkspace')
    return clone(this.state)
  }

  async insertTask(_userId: string, task: Task): Promise<void> {
    this.calls.push('insertTask')
    this.maybeFail('insertTask')
    this.state.tasks = [task, ...this.state.tasks]
  }

  async updateTask(task: Task): Promise<void> {
    this.calls.push('updateTask')
    this.maybeFail('updateTask')
    this.state.tasks = this.state.tasks.map((item) => (item.id === task.id ? task : item))
  }

  async deleteTask(taskId: string): Promise<void> {
    this.calls.push('deleteTask')
    this.maybeFail('deleteTask')
    this.state.tasks = this.state.tasks.filter((item) => item.id !== taskId)
    this.state.focusSessions = this.state.focusSessions.map((session) =>
      session.taskId === taskId ? { ...session, taskId: null } : session,
    )
  }

  async completeTask(taskId: string, successorId: string | null, today: string): Promise<void> {
    this.calls.push('completeTask')
    this.maybeFail('completeTask')
    this.lastComplete = { taskId, successorId, today }
    const target = this.state.tasks.find((item) => item.id === taskId)
    if (!target) return
    const completed: Task = { ...target, completedAt: SERVER_NOW, updatedAt: SERVER_NOW }
    let tasks = this.state.tasks.map((item) => (item.id === taskId ? completed : item))
    if (
      target.repeatRule !== 'none' &&
      successorId &&
      !hasSpawnedSuccessor(tasks, target.id)
    ) {
      const successor = buildRecurringSuccessor(target, successorId, SERVER_NOW)
      if (successor) tasks = [successor, ...tasks]
    }
    this.state.tasks = tasks
  }

  async insertNote(_userId: string, note: Note): Promise<void> {
    this.calls.push('insertNote')
    this.maybeFail('insertNote')
    this.state.notes = [note, ...this.state.notes]
  }

  async updateNote(note: Note): Promise<void> {
    this.calls.push('updateNote')
    this.maybeFail('updateNote')
    this.state.notes = this.state.notes.map((item) => (item.id === note.id ? note : item))
  }

  async deleteNote(noteId: string): Promise<void> {
    this.calls.push('deleteNote')
    this.maybeFail('deleteNote')
    this.state.notes = this.state.notes.filter((item) => item.id !== noteId)
  }

  async insertProject(_userId: string, project: Project): Promise<void> {
    this.calls.push('insertProject')
    this.maybeFail('insertProject')
    this.state.projects = [...this.state.projects, project]
  }

  async updateProject(project: Project): Promise<void> {
    this.calls.push('updateProject')
    this.maybeFail('updateProject')
    this.state.projects = this.state.projects.map((item) =>
      item.id === project.id ? project : item,
    )
  }

  async deleteProject(projectId: string): Promise<void> {
    this.calls.push('deleteProject')
    this.maybeFail('deleteProject')
    this.state.projects = this.state.projects.filter((item) => item.id !== projectId)
    this.state.tasks = this.state.tasks.map((task) =>
      task.projectId === projectId ? { ...task, projectId: null } : task,
    )
  }

  async insertFocusSession(_userId: string, session: FocusSession): Promise<void> {
    this.calls.push('insertFocusSession')
    this.maybeFail('insertFocusSession')
    this.state.focusSessions = [...this.state.focusSessions, session]
  }

  async replaceWorkspace(lists: BackupLists): Promise<void> {
    this.calls.push('replaceWorkspace')
    this.maybeFail('replaceWorkspace')
    this.state = clone(lists)
  }
}

const draft: TaskDraft = {
  title: 'Write brief',
  details: '',
  dueDate: null,
  plannedFor: null,
  isImportant: false,
  urgencyOverride: null,
  estimateMinutes: null,
  repeatRule: 'none',
  projectId: null,
}

function createClock() {
  let tick = 0
  return () => new Date(Date.parse('2026-12-23T09:00:00.000Z') + tick++ * 60_000).toISOString()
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
    createdAt: '2026-12-20T09:00:00.000Z',
    updatedAt: '2026-12-20T09:00:00.000Z',
    ...overrides,
  }
}

function makeWrapper(
  backend: WorkspaceBackend,
  options: {
    localDataForMigration?: BackupLists | null
    now?: () => string
    today?: () => string
    client?: QueryClient
  } = {},
) {
  const client =
    options.client ??
    new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 0 }, mutations: { retry: false } },
    })
  const now = options.now ?? createClock()
  const today = options.today ?? (() => '2026-12-23')
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <ToastProvider>
          <CloudDataProvider
            userId="user-1"
            backend={backend}
            now={now}
            today={today}
            localDataForMigration={options.localDataForMigration ?? null}
          >
            {children}
          </CloudDataProvider>
        </ToastProvider>
      </QueryClientProvider>
    )
  }
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  window.localStorage.clear()
})

describe('CloudDataProvider', () => {
  it('loads workspace data from the backend', async () => {
    const backend = new FakeBackend({
      tasks: [makeTask({ title: 'Remote task' })],
      notes: [],
      projects: [],
      focusSessions: [],
    })
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(backend) })

    await waitFor(() => expect(result.current.tasks).toHaveLength(1))
    expect(result.current.mode).toBe('cloud')
    expect(result.current.storageStatus).toBe('ok')
    expect(result.current.tasks[0]?.title).toBe('Remote task')
    expect(backend.calls).toContain('fetchWorkspace')
  })

  it('optimistically creates, edits, completes recurring, and deletes tasks', async () => {
    const backend = new FakeBackend({
      tasks: [
        makeTask({ id: 'task-r', title: 'Weekly review', dueDate: '2026-12-23', repeatRule: 'weekly' }),
        makeTask({ id: 'task-s', title: 'Skip me', dueDate: '2026-12-23', repeatRule: 'weekly' }),
      ],
      notes: [],
      projects: [],
      focusSessions: [],
    })
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(backend) })
    await waitFor(() => expect(result.current.tasks).toHaveLength(2))

    act(() => {
      result.current.createTask({ ...draft, title: '  New task  ' })
    })
    expect(result.current.tasks.some((task) => task.title === 'New task')).toBe(true)
    await waitFor(() => expect(backend.calls).toContain('insertTask'))
    await waitFor(() => expect(result.current.syncPending).toBe(false))

    const newTask = result.current.tasks.find((task) => task.title === 'New task')!
    act(() => {
      result.current.updateTask(newTask.id, {
        ...draft,
        title: 'Updated task',
        details: 'Details',
        isImportant: true,
      })
    })
    expect(result.current.tasks.find((task) => task.id === newTask.id)?.title).toBe('Updated task')
    await waitFor(() =>
      expect(backend.state.tasks.find((task) => task.id === newTask.id)?.title).toBe('Updated task'),
    )

    act(() => {
      result.current.toggleTaskComplete('task-r')
    })
    const successor = result.current.tasks.find((task) => task.repeatsFrom === 'task-r')
    expect(successor).toBeDefined()
    expect(successor?.dueDate).toBe('2026-12-30')
    expect(successor?.plannedFor).toBeNull()
    await waitFor(() => expect(backend.calls).toContain('completeTask'))
    expect(backend.lastComplete?.taskId).toBe('task-r')
    expect(backend.lastComplete?.successorId).toBe(successor?.id)
    expect(backend.lastComplete?.today).toBe('2026-12-23')
    await waitFor(() =>
      expect(result.current.tasks.some((task) => task.repeatsFrom === 'task-r')).toBe(true),
    )

    act(() => {
      result.current.deleteTask(newTask.id)
    })
    expect(result.current.tasks.some((task) => task.id === newTask.id)).toBe(false)
    await waitFor(() => expect(backend.state.tasks.some((task) => task.id === newTask.id)).toBe(false))

    act(() => {
      result.current.restoreTask(newTask)
    })
    expect(result.current.tasks.some((task) => task.id === newTask.id)).toBe(true)
    await waitFor(() => expect(backend.state.tasks.some((task) => task.id === newTask.id)).toBe(true))

    act(() => {
      result.current.setTaskImportant('task-r', true)
      result.current.setTaskUrgencyOverride('task-r', false)
      result.current.setTaskPlannedFor('task-r', '2026-12-23')
    })
    expect(result.current.tasks.find((task) => task.id === 'task-r')).toMatchObject({
      isImportant: true,
      urgencyOverride: false,
      plannedFor: '2026-12-23',
    })
    await waitFor(() =>
      expect(backend.state.tasks.find((task) => task.id === 'task-r')).toMatchObject({
        isImportant: true,
        urgencyOverride: false,
        plannedFor: '2026-12-23',
      }),
    )

    act(() => {
      result.current.skipTaskOccurrence('task-s')
    })
    expect(result.current.tasks.find((task) => task.id === 'task-s')?.dueDate).toBe(
      nextTaskDueDate(makeTask({ dueDate: '2026-12-23', repeatRule: 'weekly' })),
    )
  })

  it('rolls back optimistic changes and reports backend failures', async () => {
    const backend = new FakeBackend()
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(backend) })
    await waitFor(() => expect(result.current.mode).toBe('cloud'))

    backend.failNext = true
    act(() => {
      result.current.createTask({ ...draft, title: 'Will fail' })
    })
    expect(result.current.tasks).toHaveLength(1)
    await waitFor(() => expect(result.current.storageStatus).toBe('error'))
    expect(result.current.storageError).toMatch(/Could not save task/)
    expect(result.current.tasks).toHaveLength(0)
    expect(result.current.syncPending).toBe(false)
  })

  it('creates, updates, pins, deletes, and restores notes and projects', async () => {
    const backend = new FakeBackend()
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(backend) })
    await waitFor(() => expect(result.current.mode).toBe('cloud'))

    let noteId = ''
    act(() => {
      noteId = result.current.createNote({ title: 'Idea', body: 'Body', tag: 'Quick note' } as NoteDraft).id
    })
    const created = result.current.notes[0]!
    act(() => {
      result.current.updateNote(noteId, {
        title: 'Idea v2',
        body: 'Body',
        tag: 'Project idea',
      } as NoteDraft)
    })
    const updated = result.current.notes[0]!
    expect(updated.title).toBe('Idea v2')
    expect(updated.updatedAt).not.toBe(created.updatedAt)

    act(() => {
      result.current.toggleNotePin(noteId)
    })
    expect(result.current.notes[0]?.pinned).toBe(true)
    expect(result.current.notes[0]?.updatedAt).toBe(updated.updatedAt)
    await waitFor(() => expect(backend.state.notes[0]?.pinned).toBe(true))

    act(() => {
      result.current.deleteNote(noteId)
    })
    expect(result.current.notes).toHaveLength(0)
    act(() => {
      result.current.restoreNote(created)
    })
    expect(result.current.notes).toHaveLength(1)

    let projectId = ''
    act(() => {
      projectId = result.current.createProject({
        name: 'Semester 4',
        description: 'Coursework',
        color: 'green',
      } as ProjectDraft).id
    })
    act(() => {
      result.current.createTask({ ...draft, title: 'Project task', projectId })
    })
    expect(result.current.tasks[0]?.projectId).toBe(projectId)

    act(() => {
      result.current.setProjectArchived(projectId, true)
      result.current.updateProject(projectId, {
        name: 'Semester 5',
        description: '',
        color: 'blue',
      } as ProjectDraft)
    })
    expect(result.current.projects[0]).toMatchObject({ name: 'Semester 5', color: 'blue' })
    expect(result.current.projects[0]?.archivedAt).not.toBeNull()

    act(() => {
      result.current.deleteProject(projectId)
    })
    expect(result.current.projects).toHaveLength(0)
    expect(result.current.tasks.find((task) => task.title === 'Project task')?.projectId).toBeNull()
    await waitFor(() =>
      expect(backend.state.tasks.find((task) => task.title === 'Project task')?.projectId).toBeNull(),
    )
  })

  it('logs focus sessions and stops recurring tasks', async () => {
    const backend = new FakeBackend({
      tasks: [makeTask({ id: 'task-r', title: 'Recurring', repeatRule: 'weekly' })],
      notes: [],
      projects: [],
      focusSessions: [],
    })
    const { result } = renderHook(() => useData(), { wrapper: makeWrapper(backend) })
    await waitFor(() => expect(result.current.tasks).toHaveLength(1))

    act(() => {
      result.current.addFocusSession({
        taskId: 'task-r',
        startedAt: '2026-12-23T09:00:00.000Z',
        endedAt: '2026-12-23T09:25:00.000Z',
        durationSeconds: 1500,
      })
    })
    expect(result.current.focusSessions).toHaveLength(1)
    expect(result.current.focusSessions[0]).toMatchObject({ taskId: 'task-r', durationSeconds: 1500 })
    await waitFor(() => expect(backend.calls).toContain('insertFocusSession'))
    await waitFor(() => expect(backend.state.focusSessions).toHaveLength(1))

    act(() => {
      result.current.setTaskRepeatRule('task-r', 'none')
    })
    expect(result.current.tasks[0]?.repeatRule).toBe('none')
    await waitFor(() => expect(backend.state.tasks[0]?.repeatRule).toBe('none'))

    act(() => {
      result.current.deleteTask('task-r')
    })
    expect(result.current.focusSessions[0]?.taskId).toBeNull()
    await waitFor(() => expect(backend.state.focusSessions[0]?.taskId).toBeNull())
  })

  it('offers to upload local workspace data after signing in to an empty account', async () => {
    const local: BackupLists = {
      tasks: [makeTask({ id: 'local-task', title: 'Local task' })],
      notes: [],
      projects: [],
      focusSessions: [],
    }
    const backend = new FakeBackend()
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 0 }, mutations: { retry: false } },
    })
    const user = userEvent.setup()

    function Summary() {
      const data = useData()
      return (
        <div>
          <span data-testid="mode">{data.mode}</span>
          <span data-testid="count">{data.tasks.length}</span>
        </div>
      )
    }

    render(
      <QueryClientProvider client={client}>
        <ToastProvider>
          <CloudDataProvider
            userId="user-migrate"
            backend={backend}
            now={createClock()}
            localDataForMigration={local}
          >
            <Summary />
          </CloudDataProvider>
        </ToastProvider>
      </QueryClientProvider>,
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Bring your local workspace into your account?',
    })
    expect(dialog).toBeVisible()
    expect(screen.getByTestId('count')).toHaveTextContent('0')

    await user.click(screen.getByRole('button', { name: 'Upload local workspace' }))
    await waitFor(() => expect(backend.calls).toContain('replaceWorkspace'))
    await waitFor(() => expect(backend.state.tasks.some((task) => task.id === 'local-task')).toBe(true))
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('1'))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(window.localStorage.getItem('easyflow:migration-decided:user-migrate')).not.toBeNull()
  })

  it('offers explicit choices when both the account and browser have data', async () => {
    const local: BackupLists = {
      tasks: [makeTask({ id: 'local-task', title: 'Local task' })],
      notes: [],
      projects: [],
      focusSessions: [],
    }
    const backend = new FakeBackend({
      tasks: [makeTask({ id: 'cloud-task', title: 'Cloud task' })],
      notes: [],
      projects: [],
      focusSessions: [],
    })
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ToastProvider>
          <CloudDataProvider
            userId="user-both"
            backend={backend}
            now={createClock()}
            localDataForMigration={local}
          >
            <div>Content</div>
          </CloudDataProvider>
        </ToastProvider>
      </QueryClientProvider>,
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Your account and this browser both have data',
    })
    expect(dialog).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Use account data' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(backend.calls).not.toContain('replaceWorkspace')
    expect(backend.state.tasks[0]?.id).toBe('cloud-task')
  })

  it('shows a recoverable error screen when the workspace cannot be loaded', async () => {
    const backend = new FakeBackend()
    backend.failNext = true
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ToastProvider>
          <CloudDataProvider userId="user-error" backend={backend} now={createClock()}>
            <div>Loaded</div>
          </CloudDataProvider>
        </ToastProvider>
      </QueryClientProvider>,
    )

    expect(
      await screen.findByRole('heading', { name: 'Could not load your workspace' }),
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(screen.getByText('Loaded')).toBeVisible())
  })
})
