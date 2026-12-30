import { z } from 'zod'
import { isValidISODate } from './date'
import { isNoteTag } from './notes'
import { isProjectColor } from './projects'
import { normaliseRepeatRule } from './tasks'
import type {
  BackupLists,
  BackupSnapshot,
  Note,
  NoteTag,
  Project,
  ProjectColor,
  Task,
} from './types'

export const BACKUP_FORMAT = 'easyflow-backup'
export const BACKUP_VERSION = 3

const isoDateSchema = z
  .string()
  .refine((value) => isValidISODate(value), 'Expected a YYYY-MM-DD calendar date')

const timestampSchema = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Expected an ISO timestamp')

export const taskSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1).nullable(),
  title: z.string().min(1),
  details: z.string(),
  dueDate: isoDateSchema.nullable(),
  plannedFor: isoDateSchema.nullable(),
  isImportant: z.boolean(),
  urgencyOverride: z.boolean().nullable(),
  estimateMinutes: z.number().int().positive().nullable(),
  repeatRule: z.enum(['none', 'weekly', 'monthly']),
  repeatsFrom: z.string().min(1).nullable(),
  completedAt: timestampSchema.nullable(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
})

export const noteSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  body: z.string(),
  tag: z.enum(['Quick note', 'Project idea', 'Personal', 'Study note']),
  pinned: z.boolean(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
})

export const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  color: z.enum(['violet', 'green', 'orange', 'blue']),
  archivedAt: timestampSchema.nullable(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
})

export const focusSessionSchema = z.object({
  id: z.string().min(1),
  taskId: z.string().min(1).nullable(),
  startedAt: timestampSchema,
  endedAt: timestampSchema,
  durationSeconds: z.number().int().min(1).max(86400),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
})

export const backupSchemaV2 = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(2),
  exportedAt: timestampSchema,
  tasks: z.array(taskSchema),
  notes: z.array(noteSchema),
  projects: z.array(projectSchema),
})

export const backupSchemaV3 = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(3),
  exportedAt: timestampSchema,
  tasks: z.array(taskSchema),
  notes: z.array(noteSchema),
  projects: z.array(projectSchema),
  focusSessions: z.array(focusSessionSchema),
})

const legacyTaskSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  date: z.string().optional(),
  priority: z.string().optional(),
  project: z.string().optional(),
  done: z.boolean().optional(),
  quadrant: z.string().optional(),
  repeat: z.string().optional(),
})

const legacyNoteSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  body: z.string(),
  tag: z.string().optional(),
})

const legacyProjectSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  color: z.string().optional(),
})

const legacyBackupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(1),
  tasks: z.array(legacyTaskSchema),
  notes: z.array(legacyNoteSchema),
  projects: z.array(legacyProjectSchema),
})

export class BackupError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupError'
  }
}

export function createSnapshot(
  { tasks, notes, projects, focusSessions }: BackupLists,
  exportedAt: string = new Date().toISOString(),
): BackupSnapshot {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt,
    tasks,
    notes,
    projects,
    focusSessions,
  }
}

function parseJson(input: string): unknown {
  try {
    return JSON.parse(input)
  } catch {
    throw new BackupError('The selected file is not a valid EasyFlow backup.')
  }
}

function firstIssueMessage(error: z.ZodError): string {
  const issue = error.issues[0]
  if (!issue) return 'The backup contains invalid data.'
  const path = issue.path.map(String).join('.') || 'backup'
  return `The backup contains invalid data (${path}: ${issue.message}).`
}

function assertUnique(ids: string[], label: string): void {
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) {
      throw new BackupError(`The backup contains duplicate ${label} ids.`)
    }
    seen.add(id)
  }
}

/** Semantic checks shared by backup import and the local data store. */
export function assertValidLists(lists: BackupLists): void {
  assertUnique(lists.tasks.map((task) => task.id), 'task')
  assertUnique(lists.notes.map((note) => note.id), 'note')
  assertUnique(lists.projects.map((project) => project.id), 'project')
  assertUnique(lists.focusSessions.map((session) => session.id), 'focus session')
  const projectIds = new Set(lists.projects.map((project) => project.id))
  const taskIds = new Set(lists.tasks.map((task) => task.id))
  for (const task of lists.tasks) {
    if (task.projectId !== null && !projectIds.has(task.projectId)) {
      throw new BackupError('The backup contains a task linked to a missing project.')
    }
    if (task.repeatsFrom !== null && !taskIds.has(task.repeatsFrom)) {
      throw new BackupError('The backup contains a recurring task linked to a missing source task.')
    }
  }
  for (const session of lists.focusSessions) {
    if (session.taskId !== null && !taskIds.has(session.taskId)) {
      throw new BackupError('The backup contains a focus session linked to a missing task.')
    }
  }
}

function uniqueId(base: string, seen: Set<string>): string {
  let candidate = base
  let suffix = 2
  while (seen.has(candidate)) {
    candidate = `${base}-${suffix}`
    suffix += 1
  }
  seen.add(candidate)
  return candidate
}

function migrateLegacyBackup(
  legacy: z.infer<typeof legacyBackupSchema>,
  now: string,
): BackupLists {
  const projectIds = new Set<string>()
  const projects: Project[] = []
  const projectIdByName = new Map<string, string>()

  function addProject(name: string, description: string, color: ProjectColor): string {
    const id = uniqueId(`legacy-project-${projectIds.size + 1}`, projectIds)
    projectIdByName.set(name, id)
    projects.push({
      id,
      name,
      description,
      color,
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    })
    return id
  }

  for (const project of legacy.projects) {
    if (projectIdByName.has(project.name)) continue
    const color: ProjectColor =
      project.color && isProjectColor(project.color) ? project.color : 'violet'
    addProject(project.name, project.description ?? '', color)
  }

  const taskIds = new Set<string>()
  const tasks: Task[] = legacy.tasks.map((legacyTask) => {
    const quadrant = legacyTask.quadrant
    let isImportant = legacyTask.priority === 'High'
    let urgencyOverride: boolean | null = null
    if (quadrant === 'important') {
      isImportant = true
      urgencyOverride = false
    } else if (quadrant === 'urgent') {
      isImportant = true
      urgencyOverride = true
    } else if (quadrant === 'later') {
      isImportant = false
      urgencyOverride = false
    } else if (quadrant === 'quick') {
      isImportant = false
      urgencyOverride = true
    }

    let projectId: string | null = null
    const projectName = legacyTask.project?.trim()
    if (projectName && projectName !== 'Personal') {
      projectId = projectIdByName.get(projectName) ?? null
      if (!projectId) {
        projectId = addProject(projectName, '', 'violet')
      }
    }

    return {
      id: uniqueId(legacyTask.id, taskIds),
      projectId,
      title: legacyTask.title.trim() || 'Untitled task',
      details: '',
      dueDate:
        legacyTask.date && isValidISODate(legacyTask.date) ? legacyTask.date : null,
      plannedFor: null,
      isImportant,
      urgencyOverride,
      estimateMinutes: null,
      repeatRule: normaliseRepeatRule(legacyTask.repeat?.toLowerCase()),
      repeatsFrom: null,
      completedAt: legacyTask.done ? now : null,
      createdAt: now,
      updatedAt: now,
    }
  })

  const noteIds = new Set<string>()
  const notes: Note[] = legacy.notes.map((legacyNote) => {
    const tag: NoteTag =
      legacyNote.tag && isNoteTag(legacyNote.tag) ? legacyNote.tag : 'Quick note'
    return {
      id: uniqueId(legacyNote.id, noteIds),
      title: legacyNote.title.trim() || 'Untitled note',
      body: legacyNote.body,
      tag,
      pinned: false,
      createdAt: now,
      updatedAt: now,
    }
  })

  return { tasks, notes, projects, focusSessions: [] }
}

/**
 * Parse a backup file (string or already-parsed JSON) and return its validated
 * lists. Version 1 prototype backups are migrated to the production model.
 */
export function parseBackup(
  input: unknown,
  options: { now?: string } = {},
): BackupLists {
  const value = typeof input === 'string' ? parseJson(input) : input

  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new BackupError('The selected file is not a valid EasyFlow backup.')
  }

  const candidate = value as { format?: unknown; version?: unknown }
  if (candidate.format !== BACKUP_FORMAT) {
    throw new BackupError('The selected file is not a valid EasyFlow backup.')
  }

  if (candidate.version === 1) {
    const parsed = legacyBackupSchema.safeParse(value)
    if (!parsed.success) {
      throw new BackupError('The selected file is not a valid EasyFlow backup.')
    }
    return migrateLegacyBackup(parsed.data, options.now ?? new Date().toISOString())
  }

  if (candidate.version === 2) {
    const parsed = backupSchemaV2.safeParse(value)
    if (!parsed.success) {
      throw new BackupError(firstIssueMessage(parsed.error))
    }
    const migrated: BackupLists = {
      tasks: parsed.data.tasks,
      notes: parsed.data.notes,
      projects: parsed.data.projects,
      focusSessions: [],
    }
    assertValidLists(migrated)
    return migrated
  }

  if (candidate.version === 3) {
    const parsed = backupSchemaV3.safeParse(value)
    if (!parsed.success) {
      throw new BackupError(firstIssueMessage(parsed.error))
    }
    const lists: BackupLists = {
      tasks: parsed.data.tasks,
      notes: parsed.data.notes,
      projects: parsed.data.projects,
      focusSessions: parsed.data.focusSessions,
    }
    assertValidLists(lists)
    return lists
  }

  throw new BackupError('This file is not a supported EasyFlow backup version.')
}

