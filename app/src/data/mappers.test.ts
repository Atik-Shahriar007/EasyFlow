import { describe, expect, it } from 'vitest'
import type { FocusSession, Note, Project, Task } from '../domain/types'
import {
  focusSessionFromRow,
  focusSessionToInsertRow,
  noteFromRow,
  noteToInsertRow,
  noteToUpdateRow,
  projectFromRow,
  projectToInsertRow,
  projectToUpdateRow,
  taskFromRow,
  taskToInsertRow,
  taskToUpdateRow,
} from './mappers'

const STAMP = '2026-12-23T12:00:00.000Z'
const USER = 'user-1'

const task: Task = {
  id: 'task-1',
  projectId: 'project-1',
  title: 'Write brief',
  details: 'Details',
  dueDate: '2026-12-24',
  plannedFor: '2026-12-23',
  isImportant: true,
  urgencyOverride: null,
  estimateMinutes: 30,
  repeatRule: 'weekly',
  repeatsFrom: null,
  completedAt: null,
  createdAt: STAMP,
  updatedAt: STAMP,
}

const note: Note = {
  id: 'note-1',
  title: 'Idea',
  body: 'Body',
  tag: 'Project idea',
  pinned: true,
  createdAt: STAMP,
  updatedAt: STAMP,
}

const session: FocusSession = {
  id: 'session-1',
  taskId: 'task-1',
  startedAt: '2026-12-23T09:00:00.000Z',
  endedAt: '2026-12-23T09:25:00.000Z',
  durationSeconds: 1500,
  createdAt: STAMP,
  updatedAt: STAMP,
}

const project: Project = {
  id: 'project-1',
  name: 'Semester 4',
  description: 'Coursework',
  color: 'green',
  archivedAt: null,
  createdAt: STAMP,
  updatedAt: STAMP,
}

describe('database mappers', () => {
  it('round-trips tasks through insert rows', () => {
    const row = taskToInsertRow(task, USER)
    expect(row).toMatchObject({
      id: 'task-1',
      user_id: USER,
      project_id: 'project-1',
      due_date: '2026-12-24',
      planned_for: '2026-12-23',
      is_important: true,
      urgency_override: null,
      estimate_minutes: 30,
      repeat_rule: 'weekly',
      repeats_from: null,
      completed_at: null,
      created_at: STAMP,
      updated_at: STAMP,
    })
    expect(taskFromRow(row)).toEqual(task)
  })

  it('keeps user and creation fields out of task update rows', () => {
    const row = taskToUpdateRow({ ...task, title: 'Revised', updatedAt: '2026-12-24T12:00:00.000Z' })
    expect(row).not.toHaveProperty('user_id')
    expect(row).not.toHaveProperty('id')
    expect(row).not.toHaveProperty('created_at')
    expect(row).toMatchObject({ title: 'Revised', updated_at: '2026-12-24T12:00:00.000Z' })
  })

  it('round-trips notes and projects and normalises legacy values', () => {
    const noteRow = noteToInsertRow(note, USER)
    expect(noteFromRow(noteRow)).toEqual(note)
    expect(noteToUpdateRow(note)).toMatchObject({ pinned: true, updated_at: STAMP })

    const projectRow = projectToInsertRow(project, USER)
    expect(projectFromRow(projectRow)).toEqual(project)
    expect(projectToUpdateRow(project)).toMatchObject({ color: 'green', archived_at: null })

    expect(noteFromRow({ ...noteRow, tag: 'Unknown' }).tag).toBe('Quick note')
    expect(projectFromRow({ ...projectRow, color: 'magenta' }).color).toBe('violet')
  })

  it('maps focus sessions to and from database rows', () => {
    const row = focusSessionToInsertRow(session, USER)
    expect(row).toMatchObject({
      id: 'session-1',
      user_id: USER,
      task_id: 'task-1',
      started_at: '2026-12-23T09:00:00.000Z',
      ended_at: '2026-12-23T09:25:00.000Z',
      duration_seconds: 1500,
    })
    expect(focusSessionFromRow(row)).toEqual(session)
    expect(
      focusSessionFromRow({ ...row, task_id: null, ended_at: null, duration_seconds: null }),
    ).toMatchObject({
      taskId: null,
      endedAt: '2026-12-23T09:00:00.000Z',
      durationSeconds: 0,
    })
  })
})
