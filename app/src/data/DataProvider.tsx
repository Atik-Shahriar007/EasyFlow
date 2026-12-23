import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { buildRecurringSuccessor, hasSpawnedSuccessor, nextTaskDueDate } from '../domain/tasks'
import type { BackupLists, Note, Project, Task } from '../domain/types'
import type { NoteDraft, ProjectDraft, TaskDraft } from '../domain/validation'
import { createId } from '../lib/ids'
import { loadLocalData, saveLocalData, type StorageLike } from './localStore'

export type StorageStatus = 'ok' | 'error'

export interface DataContextValue {
  tasks: Task[]
  notes: Note[]
  projects: Project[]
  storageStatus: StorageStatus
  storageError: string | null
  warning: string | null
  dismissWarning: () => void
  createTask: (draft: TaskDraft) => Task
  updateTask: (id: string, draft: TaskDraft) => void
  deleteTask: (id: string) => void
  restoreTask: (task: Task) => void
  toggleTaskComplete: (id: string) => void
  setTaskImportant: (id: string, isImportant: boolean) => void
  setTaskUrgencyOverride: (id: string, urgencyOverride: boolean | null) => void
  setTaskPlannedFor: (id: string, plannedFor: string | null) => void
  skipTaskOccurrence: (id: string) => void
  createNote: (draft: NoteDraft) => Note
  updateNote: (id: string, draft: NoteDraft) => void
  deleteNote: (id: string) => void
  restoreNote: (note: Note) => void
  toggleNotePin: (id: string) => void
  createProject: (draft: ProjectDraft) => Project
  updateProject: (id: string, draft: ProjectDraft) => void
  setProjectArchived: (id: string, archived: boolean) => void
  deleteProject: (id: string) => void
  replaceAll: (lists: BackupLists) => void
}

const DataContext = createContext<DataContextValue | null>(null)

export interface DataProviderProps {
  children: ReactNode
  storage?: StorageLike | null
  now?: () => string
}

export function DataProvider({
  children,
  storage,
  now = () => new Date().toISOString(),
}: DataProviderProps) {
  const initialRef = useRef<ReturnType<typeof loadLocalData> | null>(null)
  if (initialRef.current === null) {
    initialRef.current = loadLocalData(storage)
  }
  const initial = initialRef.current

  const [data, setData] = useState<BackupLists>(initial.data)
  const [warning, setWarning] = useState<string | null>(initial.warning)
  const [storageStatus, setStorageStatus] = useState<StorageStatus>(
    initial.status === 'unavailable' ? 'error' : 'ok',
  )
  const [storageError, setStorageError] = useState<string | null>(
    initial.status === 'unavailable' ? initial.warning : null,
  )
  const storageRef = useRef(storage)

  useEffect(() => {
    storageRef.current = storage
  }, [storage])

  useEffect(() => {
    const result = saveLocalData(data, storageRef.current)
    setStorageStatus(result.ok ? 'ok' : 'error')
    setStorageError(result.ok ? null : result.error)
  }, [data])

  function validProjectId(projectId: string | null, projects: Project[]): string | null {
    if (projectId === null) return null
    return projects.some((project) => project.id === projectId) ? projectId : null
  }

  function createTask(draft: TaskDraft): Task {
    const timestamp = now()
    const task: Task = {
      id: createId(),
      projectId: validProjectId(draft.projectId, data.projects),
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
    setData((current) => ({
      ...current,
      tasks: [task, ...current.tasks],
    }))
    return task
  }

  function updateTask(id: string, draft: TaskDraft): void {
    const timestamp = now()
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) =>
        task.id === id
          ? {
              ...task,
              projectId: validProjectId(draft.projectId, current.projects),
              title: draft.title.trim(),
              details: draft.details.trim(),
              dueDate: draft.dueDate,
              plannedFor: draft.plannedFor,
              isImportant: draft.isImportant,
              urgencyOverride: draft.urgencyOverride,
              estimateMinutes: draft.estimateMinutes,
              repeatRule: draft.repeatRule,
              updatedAt: timestamp,
            }
          : task,
      ),
    }))
  }

  function patchTask(id: string, patch: Partial<Task>): void {
    const timestamp = now()
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) =>
        task.id === id ? { ...task, ...patch, updatedAt: timestamp } : task,
      ),
    }))
  }

  function deleteTask(id: string): void {
    setData((current) => ({
      ...current,
      tasks: current.tasks.filter((task) => task.id !== id),
    }))
  }

  function restoreTask(task: Task): void {
    setData((current) =>
      current.tasks.some((existing) => existing.id === task.id)
        ? current
        : { ...current, tasks: [task, ...current.tasks] },
    )
  }

  function toggleTaskComplete(id: string): void {
    const timestamp = now()
    setData((current) => {
      const target = current.tasks.find((task) => task.id === id)
      if (!target) return current

      if (target.completedAt !== null) {
        return {
          ...current,
          tasks: current.tasks.map((task) =>
            task.id === id ? { ...task, completedAt: null, updatedAt: timestamp } : task,
          ),
        }
      }

      const completed: Task = { ...target, completedAt: timestamp, updatedAt: timestamp }
      let tasks = current.tasks.map((task) => (task.id === id ? completed : task))

      if (target.repeatRule !== 'none' && !hasSpawnedSuccessor(current.tasks, target.id)) {
        const successor = buildRecurringSuccessor(target, createId(), timestamp)
        if (successor) tasks = [successor, ...tasks]
      }

      return { ...current, tasks }
    })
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
    const timestamp = now()
    setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) => {
        if (task.id !== id || task.completedAt !== null || task.repeatRule === 'none') {
          return task
        }
        return {
          ...task,
          dueDate: nextTaskDueDate(task),
          plannedFor: null,
          updatedAt: timestamp,
        }
      }),
    }))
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
    setData((current) => ({ ...current, notes: [note, ...current.notes] }))
    return note
  }

  function updateNote(id: string, draft: NoteDraft): void {
    const timestamp = now()
    setData((current) => ({
      ...current,
      notes: current.notes.map((note) =>
        note.id === id
          ? {
              ...note,
              title: draft.title.trim(),
              body: draft.body,
              tag: draft.tag,
              updatedAt: timestamp,
            }
          : note,
      ),
    }))
  }

  function deleteNote(id: string): void {
    setData((current) => ({
      ...current,
      notes: current.notes.filter((note) => note.id !== id),
    }))
  }

  function restoreNote(note: Note): void {
    setData((current) =>
      current.notes.some((existing) => existing.id === note.id)
        ? current
        : { ...current, notes: [note, ...current.notes] },
    )
  }

  function toggleNotePin(id: string): void {
    setData((current) => ({
      ...current,
      notes: current.notes.map((note) =>
        note.id === id ? { ...note, pinned: !note.pinned } : note,
      ),
    }))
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
    setData((current) => ({ ...current, projects: [...current.projects, project] }))
    return project
  }

  function updateProject(id: string, draft: ProjectDraft): void {
    const timestamp = now()
    setData((current) => ({
      ...current,
      projects: current.projects.map((project) =>
        project.id === id
          ? {
              ...project,
              name: draft.name.trim(),
              description: draft.description.trim(),
              color: draft.color,
              updatedAt: timestamp,
            }
          : project,
      ),
    }))
  }

  function setProjectArchived(id: string, archived: boolean): void {
    const timestamp = now()
    setData((current) => ({
      ...current,
      projects: current.projects.map((project) =>
        project.id === id
          ? {
              ...project,
              archivedAt: archived ? timestamp : null,
              updatedAt: timestamp,
            }
          : project,
      ),
    }))
  }

  function deleteProject(id: string): void {
    const timestamp = now()
    setData((current) => ({
      ...current,
      projects: current.projects.filter((project) => project.id !== id),
      tasks: current.tasks.map((task) =>
        task.projectId === id
          ? { ...task, projectId: null, updatedAt: timestamp }
          : task,
      ),
    }))
  }

  function replaceAll(lists: BackupLists): void {
    setData({
      tasks: [...lists.tasks],
      notes: [...lists.notes],
      projects: [...lists.projects],
    })
  }

  const value: DataContextValue = {
    tasks: data.tasks,
    notes: data.notes,
    projects: data.projects,
    storageStatus,
    storageError,
    warning,
    dismissWarning: () => setWarning(null),
    createTask,
    updateTask,
    deleteTask,
    restoreTask,
    toggleTaskComplete,
    setTaskImportant,
    setTaskUrgencyOverride,
    setTaskPlannedFor,
    skipTaskOccurrence,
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

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData(): DataContextValue {
  const context = useContext(DataContext)
  if (!context) {
    throw new Error('useData must be used within a DataProvider')
  }
  return context
}
