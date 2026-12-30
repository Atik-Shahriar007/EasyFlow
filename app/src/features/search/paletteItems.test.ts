import { describe, expect, it } from 'vitest'
import type { BackupLists, Note, Project, Task } from '../../domain/types'
import { buildPaletteGroups } from './paletteItems'

const STAMP = '2026-12-23T12:00:00.000Z'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    projectId: null,
    title: 'Alpha report',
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

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: 'note-1',
    title: 'Beta note',
    body: 'Campus routes',
    tag: 'Project idea',
    pinned: false,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...overrides,
  }
}

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'project-1',
    name: 'Gamma project',
    description: 'Coursework',
    color: 'violet',
    archivedAt: null,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...overrides,
  }
}

const data: BackupLists = {
  tasks: [makeTask()],
  notes: [makeNote()],
  projects: [makeProject()],
  focusSessions: [],
}

const TODAY = '2026-12-23'

describe('command palette item builder', () => {
  it('shows quick actions when the query is empty', () => {
    const groups = buildPaletteGroups(data, '', TODAY)
    expect(groups).toHaveLength(1)
    expect(groups[0]?.label).toBe('Quick actions')
    expect(groups[0]?.items.some((item) => item.action === 'new-task')).toBe(true)
    expect(groups[0]?.items.some((item) => item.kind === 'task')).toBe(false)
  })

  it('matches actions, tasks, notes, and projects for a query', () => {
    const taskGroups = buildPaletteGroups(data, 'alpha', TODAY)
    expect(taskGroups.map((group) => group.label)).toEqual(['Tasks'])
    expect(taskGroups[0]?.items[0]).toMatchObject({ taskId: 'task-1', label: 'Alpha report' })

    const noteGroups = buildPaletteGroups(data, 'campus', TODAY)
    expect(noteGroups.map((group) => group.label)).toEqual(['Notes'])
    expect(noteGroups[0]?.items[0]).toMatchObject({ noteId: 'note-1', label: 'Beta note' })

    const projectGroups = buildPaletteGroups(data, 'gamma', TODAY)
    expect(projectGroups.map((group) => group.label)).toEqual(['Projects'])
    expect(projectGroups[0]?.items[0]).toMatchObject({ projectId: 'project-1' })

    const actionGroups = buildPaletteGroups(data, 'new note', TODAY)
    expect(actionGroups[0]?.items[0]?.action).toBe('new-note')
  })

  it('returns no groups when nothing matches', () => {
    expect(buildPaletteGroups(data, 'zzzzzz', TODAY)).toEqual([])
  })

  it('limits each result group to five items', () => {
    const manyTasks = Array.from({ length: 8 }, (_, index) =>
      makeTask({ id: `t${index}`, title: `Report ${index}` }),
    )
    const groups = buildPaletteGroups({ ...data, tasks: manyTasks }, 'report', TODAY)
    expect(groups[0]?.items).toHaveLength(5)
  })
})
