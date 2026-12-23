export type RepeatRule = 'none' | 'weekly' | 'monthly'

export interface Task {
  id: string
  projectId: string | null
  title: string
  details: string
  /** Deadline as a local calendar date (YYYY-MM-DD). Drives urgency. */
  dueDate: string | null
  /** Day the user intends to work on the task (YYYY-MM-DD). Never drives urgency. */
  plannedFor: string | null
  isImportant: boolean
  /** null = urgency computed from dueDate; true/false = manual override. */
  urgencyOverride: boolean | null
  estimateMinutes: number | null
  repeatRule: RepeatRule
  /** Id of the task whose completion spawned this recurring occurrence. */
  repeatsFrom: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export type NoteTag = 'Quick note' | 'Project idea' | 'Personal' | 'Study note'

export interface Note {
  id: string
  title: string
  body: string
  tag: NoteTag
  pinned: boolean
  createdAt: string
  updatedAt: string
}

export type ProjectColor = 'violet' | 'green' | 'orange' | 'blue'

export interface Project {
  id: string
  name: string
  description: string
  color: ProjectColor
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface BackupLists {
  tasks: Task[]
  notes: Note[]
  projects: Project[]
}

export interface BackupSnapshotV2 extends BackupLists {
  format: 'easyflow-backup'
  version: 2
  exportedAt: string
}
