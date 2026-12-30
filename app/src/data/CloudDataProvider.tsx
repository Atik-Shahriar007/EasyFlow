import { useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  buildRecurringSuccessor,
  hasSpawnedSuccessor,
  nextTaskDueDate,
} from '../domain/tasks'
import { toLocalISODate } from '../domain/date'
import type { BackupLists, FocusSession, Note, Project, RepeatRule, Task } from '../domain/types'
import type { NoteDraft, ProjectDraft, TaskDraft } from '../domain/validation'
import { createId } from '../lib/ids'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { useToast } from '../ui/toast-context'
import { DataContext, type DataContextValue, type FocusSessionDraft } from './data-context'
import { emptyData, loadLocalData } from './localStore'
import type { WorkspaceBackend } from './remoteBackend'

export interface CloudDataProviderProps {
  children: ReactNode
  userId: string
  backend: WorkspaceBackend
  now?: () => string
  today?: () => string
  /** Test hook; production reads the browser's local workspace snapshot. */
  localDataForMigration?: BackupLists | null
  onSignOut?: () => void
}

function migrationFlagKey(userId: string): string {
  return `easyflow:migration-decided:${userId}`
}

function localSignature(data: BackupLists): string {
  const latest = [...data.tasks, ...data.notes, ...data.projects, ...data.focusSessions]
    .map((item) => {
      if ('updatedAt' in item) return item.updatedAt
      return ''
    })
    .sort()
    .at(-1)
  return `${data.tasks.length}:${data.notes.length}:${data.projects.length}:${data.focusSessions.length}:${latest ?? ''}`
}

function hasData(data: BackupLists): boolean {
  return (
    data.tasks.length > 0 ||
    data.notes.length > 0 ||
    data.projects.length > 0 ||
    data.focusSessions.length > 0
  )
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export function CloudDataProvider({
  children,
  userId,
  backend,
  now = () => new Date().toISOString(),
  today = toLocalISODate,
  localDataForMigration,
  onSignOut,
}: CloudDataProviderProps) {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const workspaceKey = useMemo(() => ['workspace', userId] as const, [userId])
  const query = useQuery({
    queryKey: workspaceKey,
    queryFn: () => backend.fetchWorkspace(userId),
  })

  const [pendingCount, setPendingCount] = useState(0)
  const [lastError, setLastError] = useState<string | null>(null)

  const [localData] = useState<BackupLists | null>(() =>
    localDataForMigration === undefined ? loadLocalData().data : localDataForMigration,
  )
  const localHasData = localData !== null && hasData(localData)
  const signature = localData && localHasData ? localSignature(localData) : ''

  const [migrationOpen, setMigrationOpen] = useState<boolean>(() => {
    if (!localData || !localHasData) return false
    try {
      return window.localStorage.getItem(migrationFlagKey(userId)) !== signature
    } catch {
      return true
    }
  })

  function closeMigration(): void {
    setMigrationOpen(false)
    try {
      window.localStorage.setItem(migrationFlagKey(userId), signature)
    } catch {
      // The prompt is only shown again if storage cannot remember the choice.
    }
  }

  function currentData(): BackupLists {
    return queryClient.getQueryData<BackupLists>(workspaceKey) ?? emptyData()
  }

  function validProjectId(projectId: string | null, projects: Project[]): string | null {
    if (projectId === null) return null
    return projects.some((project) => project.id === projectId) ? projectId : null
  }

  function mutate(
    optimistic: (current: BackupLists) => BackupLists,
    remote: () => Promise<void>,
    errorMessage: string,
  ): void {
    const previous = queryClient.getQueryData<BackupLists>(workspaceKey)
    if (previous) {
      queryClient.setQueryData<BackupLists>(workspaceKey, optimistic(previous))
    }
    setPendingCount((count) => count + 1)
    void (async () => {
      try {
        await remote()
        setLastError(null)
        await queryClient.invalidateQueries({ queryKey: workspaceKey })
      } catch (error) {
        if (previous) queryClient.setQueryData<BackupLists>(workspaceKey, previous)
        const detail = error instanceof Error && error.message ? ` (${error.message})` : ''
        setLastError(`${errorMessage}${detail}`)
        notify(errorMessage, { tone: 'error' })
      } finally {
        setPendingCount((count) => Math.max(0, count - 1))
      }
    })()
  }

  function createTask(draft: TaskDraft): Task {
    const timestamp = now()
    const projects = currentData().projects
    const task: Task = {
      id: createId(),
      projectId: validProjectId(draft.projectId, projects),
      title: draft.title.trim(),
      details: draft.details.trim(),
      dueDate: draft.dueDate,
      plannedFor: draft.plannedFor,
      isImportant: draft.isImportant,
      urgencyOverride: draft.urgencyOverride,
      estimateMinutes: draft.estimateMinutes,
      repeatRule: draft.repeatRule,
      repeatsFrom: null,
      completedAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    mutate(
      (current) => ({ ...current, tasks: [task, ...current.tasks] }),
      () => backend.insertTask(userId, task),
      'Could not save task.',
    )
    return task
  }

  function updateTask(id: string, draft: TaskDraft): void {
    const current = currentData()
    const existing = current.tasks.find((task) => task.id === id)
    if (!existing) return
    const updated: Task = {
      ...existing,
      projectId: validProjectId(draft.projectId, current.projects),
      title: draft.title.trim(),
      details: draft.details.trim(),
      dueDate: draft.dueDate,
      plannedFor: draft.plannedFor,
      isImportant: draft.isImportant,
      urgencyOverride: draft.urgencyOverride,
      estimateMinutes: draft.estimateMinutes,
      repeatRule: draft.repeatRule,
      updatedAt: now(),
    }
    mutate(
      (data) => ({
        ...data,
        tasks: data.tasks.map((task) => (task.id === id ? updated : task)),
      }),
      () => backend.updateTask(updated),
      'Could not update task.',
    )
  }

  function patchTask(id: string, patch: Partial<Task>): void {
    const existing = currentData().tasks.find((task) => task.id === id)
    if (!existing) return
    const updated: Task = { ...existing, ...patch, updatedAt: now() }
    mutate(
      (data) => ({
        ...data,
        tasks: data.tasks.map((task) => (task.id === id ? updated : task)),
      }),
      () => backend.updateTask(updated),
      'Could not update task.',
    )
  }

  function deleteTask(id: string): void {
    if (!currentData().tasks.some((task) => task.id === id)) return
    const timestamp = now()
    mutate(
      (data) => ({
        ...data,
        tasks: data.tasks.filter((task) => task.id !== id),
        focusSessions: data.focusSessions.map((session) =>
          session.taskId === id ? { ...session, taskId: null, updatedAt: timestamp } : session,
        ),
      }),
      () => backend.deleteTask(id),
      'Could not delete task.',
    )
  }

  function restoreTask(task: Task): void {
    if (currentData().tasks.some((existing) => existing.id === task.id)) return
    mutate(
      (data) => ({ ...data, tasks: [task, ...data.tasks] }),
      () => backend.insertTask(userId, task),
      'Could not restore task.',
    )
  }

  function toggleTaskComplete(id: string): void {
    const current = currentData()
    const target = current.tasks.find((task) => task.id === id)
    if (!target) return
    const timestamp = now()

    if (target.completedAt !== null) {
      const updated: Task = { ...target, completedAt: null, updatedAt: timestamp }
      mutate(
        (data) => ({
          ...data,
          tasks: data.tasks.map((task) => (task.id === id ? updated : task)),
        }),
        () => backend.updateTask(updated),
        'Could not update task.',
      )
      return
    }

    const completed: Task = { ...target, completedAt: timestamp, updatedAt: timestamp }
    const successor =
      target.repeatRule !== 'none' && !hasSpawnedSuccessor(current.tasks, target.id)
        ? buildRecurringSuccessor(target, createId(), timestamp)
        : null

    mutate(
      (data) => {
        const tasks = data.tasks.map((task) => (task.id === id ? completed : task))
        return { ...data, tasks: successor ? [successor, ...tasks] : tasks }
      },
      () => backend.completeTask(id, successor?.id ?? null, today()),
      'Could not complete task.',
    )
  }

  function setTaskImportant(id: string, isImportant: boolean): void {
    patchTask(id, { isImportant })
  }

  function setTaskUrgencyOverride(id: string, urgencyOverride: boolean | null): void {
    patchTask(id, { urgencyOverride })
  }

  function setTaskPlannedFor(id: string, plannedFor: string | null): void {
    patchTask(id, { plannedFor })
  }

  function skipTaskOccurrence(id: string): void {
    const target = currentData().tasks.find((task) => task.id === id)
    if (!target || target.completedAt !== null || target.repeatRule === 'none') return
    const updated: Task = {
      ...target,
      dueDate: nextTaskDueDate(target),
      plannedFor: null,
      updatedAt: now(),
    }
    mutate(
      (data) => ({
        ...data,
        tasks: data.tasks.map((task) => (task.id === id ? updated : task)),
      }),
      () => backend.updateTask(updated),
      'Could not skip task.',
    )
  }

  function setTaskRepeatRule(id: string, repeatRule: RepeatRule): void {
    patchTask(id, { repeatRule })
  }

  function addFocusSession(draft: FocusSessionDraft): FocusSession {
    const timestamp = now()
    const session: FocusSession = {
      id: createId(),
      taskId: draft.taskId,
      startedAt: draft.startedAt,
      endedAt: draft.endedAt,
      durationSeconds: draft.durationSeconds,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    mutate(
      (current) => ({ ...current, focusSessions: [...current.focusSessions, session] }),
      () => backend.insertFocusSession(userId, session),
      'Could not save focus session.',
    )
    return session
  }

  function createNote(draft: NoteDraft): Note {
    const timestamp = now()
    const note: Note = {
      id: createId(),
      title: draft.title.trim(),
      body: draft.body,
      tag: draft.tag,
      pinned: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    mutate(
      (current) => ({ ...current, notes: [note, ...current.notes] }),
      () => backend.insertNote(userId, note),
      'Could not save note.',
    )
    return note
  }

  function updateNote(id: string, draft: NoteDraft): void {
    const existing = currentData().notes.find((note) => note.id === id)
    if (!existing) return
    const updated: Note = {
      ...existing,
      title: draft.title.trim(),
      body: draft.body,
      tag: draft.tag,
      updatedAt: now(),
    }
    mutate(
      (data) => ({
        ...data,
        notes: data.notes.map((note) => (note.id === id ? updated : note)),
      }),
      () => backend.updateNote(updated),
      'Could not update note.',
    )
  }

  function deleteNote(id: string): void {
    if (!currentData().notes.some((note) => note.id === id)) return
    mutate(
      (data) => ({ ...data, notes: data.notes.filter((note) => note.id !== id) }),
      () => backend.deleteNote(id),
      'Could not delete note.',
    )
  }

  function restoreNote(note: Note): void {
    if (currentData().notes.some((existing) => existing.id === note.id)) return
    mutate(
      (data) => ({ ...data, notes: [note, ...data.notes] }),
      () => backend.insertNote(userId, note),
      'Could not restore note.',
    )
  }

  function toggleNotePin(id: string): void {
    const existing = currentData().notes.find((note) => note.id === id)
    if (!existing) return
    const updated: Note = { ...existing, pinned: !existing.pinned }
    mutate(
      (data) => ({
        ...data,
        notes: data.notes.map((note) => (note.id === id ? updated : note)),
      }),
      () => backend.updateNote(updated),
      'Could not update note.',
    )
  }

  function createProject(draft: ProjectDraft): Project {
    const timestamp = now()
    const project: Project = {
      id: createId(),
      name: draft.name.trim(),
      description: draft.description.trim(),
      color: draft.color,
      archivedAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    mutate(
      (current) => ({ ...current, projects: [...current.projects, project] }),
      () => backend.insertProject(userId, project),
      'Could not save project.',
    )
    return project
  }

  function updateProject(id: string, draft: ProjectDraft): void {
    const existing = currentData().projects.find((project) => project.id === id)
    if (!existing) return
    const updated: Project = {
      ...existing,
      name: draft.name.trim(),
      description: draft.description.trim(),
      color: draft.color,
      updatedAt: now(),
    }
    mutate(
      (data) => ({
        ...data,
        projects: data.projects.map((project) => (project.id === id ? updated : project)),
      }),
      () => backend.updateProject(updated),
      'Could not update project.',
    )
  }

  function setProjectArchived(id: string, archived: boolean): void {
    const existing = currentData().projects.find((project) => project.id === id)
    if (!existing) return
    const timestamp = now()
    const updated: Project = {
      ...existing,
      archivedAt: archived ? timestamp : null,
      updatedAt: timestamp,
    }
    mutate(
      (data) => ({
        ...data,
        projects: data.projects.map((project) => (project.id === id ? updated : project)),
      }),
      () => backend.updateProject(updated),
      'Could not update project.',
    )
  }

  function deleteProject(id: string): void {
    if (!currentData().projects.some((project) => project.id === id)) return
    const timestamp = now()
    mutate(
      (data) => ({
        ...data,
        projects: data.projects.filter((project) => project.id !== id),
        tasks: data.tasks.map((task) =>
          task.projectId === id ? { ...task, projectId: null, updatedAt: timestamp } : task,
        ),
      }),
      () => backend.deleteProject(id),
      'Could not delete project.',
    )
  }

  function replaceAll(lists: BackupLists): void {
    mutate(
      () => ({
        tasks: [...lists.tasks],
        notes: [...lists.notes],
        projects: [...lists.projects],
        focusSessions: [...lists.focusSessions],
      }),
      () => backend.replaceWorkspace(lists),
      'Could not replace workspace.',
    )
  }

  if (query.isPending && !query.data) {
    return (
      <main
        style={{
          display: 'grid',
          placeItems: 'center',
          minHeight: '100vh',
          padding: 'var(--space-6)',
        }}
      >
        <p role="status" style={{ color: 'var(--color-text-muted)' }}>
          Loading your workspace…
        </p>
      </main>
    )
  }

  if (query.isError && !query.data) {
    return (
      <main
        style={{
          display: 'grid',
          placeItems: 'center',
          minHeight: '100vh',
          padding: 'var(--space-6)',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: '44ch' }}>
          <h1 style={{ marginBottom: 'var(--space-2)' }}>Could not load your workspace</h1>
          <p style={{ margin: '0 0 var(--space-4)', color: 'var(--color-text-muted)' }}>
            Check your connection and try again. Your locally stored workspace in this
            browser is not affected.
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button onClick={() => void query.refetch()}>Try again</Button>
            {onSignOut && (
              <Button variant="secondary" onClick={() => void onSignOut()}>
                Sign out
              </Button>
            )}
          </div>
        </div>
      </main>
    )
  }

  const data = query.data ?? emptyData()
  const queryError = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : 'Could not reach EasyFlow sync.'
    : null
  const errorMessage = lastError ?? queryError
  const cloudEmpty = !hasData(data)

  const value: DataContextValue = {
    mode: 'cloud',
    syncPending: pendingCount > 0,
    tasks: data.tasks,
    notes: data.notes,
    projects: data.projects,
    focusSessions: data.focusSessions,
    storageStatus: errorMessage ? 'error' : 'ok',
    storageError: errorMessage,
    warning: null,
    dismissWarning: () => {},
    createTask,
    updateTask,
    deleteTask,
    restoreTask,
    toggleTaskComplete,
    setTaskImportant,
    setTaskUrgencyOverride,
    setTaskPlannedFor,
    skipTaskOccurrence,
    setTaskRepeatRule,
    addFocusSession,
    createNote,
    updateNote,
    deleteNote,
    restoreNote,
    toggleNotePin,
    createProject,
    updateProject,
    setProjectArchived,
    deleteProject,
    replaceAll,
  }

  const localCounts = localData
    ? `${countLabel(localData.tasks.length, 'task', 'tasks')}, ${countLabel(localData.notes.length, 'note', 'notes')}, and ${countLabel(localData.projects.length, 'project', 'projects')}`
    : ''
  const accountCounts = `${countLabel(data.tasks.length, 'task', 'tasks')}, ${countLabel(data.notes.length, 'note', 'notes')}, and ${countLabel(data.projects.length, 'project', 'projects')}`

  return (
    <DataContext.Provider value={value}>
      {children}
      {localData && localHasData && query.isSuccess && (
        <Dialog
          open={migrationOpen}
          title={
            cloudEmpty
              ? 'Bring your local workspace into your account?'
              : 'Your account and this browser both have data'
          }
          description={
            cloudEmpty
              ? `This browser has ${localCounts}. Upload them to sync across your devices, or keep them only on this device.`
              : `Your account has ${accountCounts}. This browser has ${localCounts}. Choose which workspace to use now; the browser copy stays saved until you erase it.`
          }
          onClose={closeMigration}
          footer={
            cloudEmpty ? (
              <>
                <Button variant="secondary" onClick={closeMigration}>
                  Keep local data only
                </Button>
                <Button
                  onClick={() => {
                    closeMigration()
                    replaceAll(localData)
                  }}
                >
                  Upload local workspace
                </Button>
              </>
            ) : (
              <>
                <Button variant="secondary" onClick={closeMigration}>
                  Use account data
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    closeMigration()
                    replaceAll(localData)
                  }}
                >
                  Replace account with local data
                </Button>
              </>
            )
          }
        />
      )}
    </DataContext.Provider>
  )
}
