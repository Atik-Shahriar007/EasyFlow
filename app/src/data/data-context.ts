import { createContext, useContext } from 'react'
import type { BackupLists, Note, Project, Task } from '../domain/types'
import type { NoteDraft, ProjectDraft, TaskDraft } from '../domain/validation'

export type StorageStatus = 'ok' | 'error'
export type WorkspaceMode = 'local' | 'cloud'

export interface DataContextValue {
  mode: WorkspaceMode
  syncPending: boolean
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

export const DataContext = createContext<DataContextValue | null>(null)

export function useData(): DataContextValue {
  const context = useContext(DataContext)
  if (!context) {
    throw new Error('useData must be used within a DataProvider')
  }
  return context
}
