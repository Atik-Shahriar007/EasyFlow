import { normaliseRepeatRule } from '../domain/tasks'
import type { FocusSession, Note, Project, Task } from '../domain/types'

export interface TaskRow {
  id: string
  user_id: string
  project_id: string | null
  title: string
  details: string
  due_date: string | null
  planned_for: string | null
  is_important: boolean
  urgency_override: boolean | null
  estimate_minutes: number | null
  repeat_rule: string
  repeats_from: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface NoteRow {
  id: string
  user_id: string
  title: string
  body: string
  tag: string
  pinned: boolean
  created_at: string
  updated_at: string
}

export interface ProjectRow {
  id: string
  user_id: string
  name: string
  description: string
  color: string
  archived_at: string | null
  created_at: string
  updated_at: string
}

export function taskFromRow(row: TaskRow): Task {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    details: row.details ?? '',
    dueDate: row.due_date,
    plannedFor: row.planned_for,
    isImportant: row.is_important,
    urgencyOverride: row.urgency_override,
    estimateMinutes: row.estimate_minutes,
    repeatRule: normaliseRepeatRule(row.repeat_rule),
    repeatsFrom: row.repeats_from,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function taskToInsertRow(task: Task, userId: string) {
  return {
    id: task.id,
    user_id: userId,
    project_id: task.projectId,
    title: task.title,
    details: task.details,
    due_date: task.dueDate,
    planned_for: task.plannedFor,
    is_important: task.isImportant,
    urgency_override: task.urgencyOverride,
    estimate_minutes: task.estimateMinutes,
    repeat_rule: task.repeatRule,
    repeats_from: task.repeatsFrom,
    completed_at: task.completedAt,
    created_at: task.createdAt,
    updated_at: task.updatedAt,
  }
}

export function taskToUpdateRow(task: Task) {
  return {
    project_id: task.projectId,
    title: task.title,
    details: task.details,
    due_date: task.dueDate,
    planned_for: task.plannedFor,
    is_important: task.isImportant,
    urgency_override: task.urgencyOverride,
    estimate_minutes: task.estimateMinutes,
    repeat_rule: task.repeatRule,
    completed_at: task.completedAt,
    updated_at: task.updatedAt,
  }
}

export function noteFromRow(row: NoteRow): Note {
  const tag = ['Quick note', 'Project idea', 'Personal', 'Study note'].includes(row.tag)
    ? (row.tag as Note['tag'])
    : 'Quick note'
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    tag,
    pinned: row.pinned,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function noteToInsertRow(note: Note, userId: string) {
  return {
    id: note.id,
    user_id: userId,
    title: note.title,
    body: note.body,
    tag: note.tag,
    pinned: note.pinned,
    created_at: note.createdAt,
    updated_at: note.updatedAt,
  }
}

export function noteToUpdateRow(note: Note) {
  return {
    title: note.title,
    body: note.body,
    tag: note.tag,
    pinned: note.pinned,
    updated_at: note.updatedAt,
  }
}

export interface FocusSessionRow {
  id: string
  user_id: string
  task_id: string | null
  started_at: string
  ended_at: string | null
  duration_seconds: number | null
  created_at: string
  updated_at: string
}

export function focusSessionFromRow(row: FocusSessionRow): FocusSession {
  return {
    id: row.id,
    taskId: row.task_id,
    startedAt: row.started_at,
    endedAt: row.ended_at ?? row.started_at,
    durationSeconds: row.duration_seconds ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function focusSessionToInsertRow(session: FocusSession, userId: string) {
  return {
    id: session.id,
    user_id: userId,
    task_id: session.taskId,
    started_at: session.startedAt,
    ended_at: session.endedAt,
    duration_seconds: session.durationSeconds,
    created_at: session.createdAt,
    updated_at: session.updatedAt,
  }
}

export function projectFromRow(row: ProjectRow): Project {
  const color = ['violet', 'green', 'orange', 'blue'].includes(row.color)
    ? (row.color as Project['color'])
    : 'violet'
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    color,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function projectToInsertRow(project: Project, userId: string) {
  return {
    id: project.id,
    user_id: userId,
    name: project.name,
    description: project.description,
    color: project.color,
    archived_at: project.archivedAt,
    created_at: project.createdAt,
    updated_at: project.updatedAt,
  }
}

export function projectToUpdateRow(project: Project) {
  return {
    name: project.name,
    description: project.description,
    color: project.color,
    archived_at: project.archivedAt,
    updated_at: project.updatedAt,
  }
}
