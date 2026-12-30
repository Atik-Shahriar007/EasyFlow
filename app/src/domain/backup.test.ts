import { describe, expect, it } from 'vitest'
import {
  BackupError,
  createSnapshot,
  parseBackup,
} from './backup'
import type { FocusSession, Note, Project, Task } from './types'

const NOW = '2026-12-23T12:00:00.000Z'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    projectId: 'project-1',
    title: 'Task',
    details: 'Details',
    dueDate: '2026-12-24',
    plannedFor: '2026-12-23',
    isImportant: true,
    urgencyOverride: null,
    estimateMinutes: 30,
    repeatRule: 'weekly',
    repeatsFrom: null,
    completedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: 'note-1',
    title: 'Note',
    body: 'Body',
    tag: 'Quick note',
    pinned: false,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'project-1',
    name: 'Project',
    description: '',
    color: 'violet',
    archivedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function makeFocusSession(overrides: Partial<FocusSession> = {}): FocusSession {
  return {
    id: 'session-1',
    taskId: 'task-1',
    startedAt: '2026-12-23T09:00:00.000Z',
    endedAt: '2026-12-23T09:25:00.000Z',
    durationSeconds: 1500,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

function makeLists() {
  return {
    tasks: [makeTask()],
    notes: [makeNote()],
    projects: [makeProject()],
    focusSessions: [makeFocusSession()],
  }
}

describe('backup v3', () => {
  it('round-trips a versioned snapshot including focus sessions', () => {
    const lists = makeLists()
    const snapshot = createSnapshot(lists, NOW)
    expect(snapshot.format).toBe('easyflow-backup')
    expect(snapshot.version).toBe(3)
    expect(parseBackup(JSON.stringify(snapshot))).toEqual(lists)
  })

  it('migrates version 2 backups by adding an empty focus session list', () => {
    const lists = makeLists()
    const legacyV2 = {
      format: 'easyflow-backup',
      version: 2,
      exportedAt: NOW,
      tasks: lists.tasks,
      notes: lists.notes,
      projects: lists.projects,
    }
    expect(parseBackup(legacyV2)).toEqual({ ...lists, focusSessions: [] })
  })

  it('rejects invalid JSON and non-object payloads', () => {
    expect(() => parseBackup('{')).toThrow(BackupError)
    expect(() => parseBackup('[]')).toThrow(/not a valid EasyFlow backup/)
    expect(() => parseBackup(null)).toThrow(/not a valid EasyFlow backup/)
  })

  it('rejects unsupported formats and versions', () => {
    expect(() => parseBackup({ format: 'other', version: 2 })).toThrow(/not a valid EasyFlow backup/)
    expect(() => parseBackup({ format: 'easyflow-backup', version: 99 })).toThrow(
      /not a supported EasyFlow backup version/,
    )
  })

  it('reports invalid fields and impossible dates', () => {
    const snapshot = createSnapshot(
      {
        ...makeLists(),
        tasks: [makeTask({ dueDate: '2026-02-30' })],
      },
      NOW,
    )
    expect(() => parseBackup(snapshot)).toThrow(/dueDate/)
  })

  it('rejects duplicate ids and dangling project links', () => {
    const duplicate = createSnapshot(
      { ...makeLists(), notes: [makeNote(), makeNote()] },
      NOW,
    )
    expect(() => parseBackup(duplicate)).toThrow(/duplicate note ids/)

    const dangling = createSnapshot(
      { ...makeLists(), tasks: [makeTask({ projectId: 'missing' })] },
      NOW,
    )
    expect(() => parseBackup(dangling)).toThrow(/missing project/)

    const orphanRecurrence = createSnapshot(
      { ...makeLists(), tasks: [makeTask({ repeatsFrom: 'missing-source' })] },
      NOW,
    )
    expect(() => parseBackup(orphanRecurrence)).toThrow(/missing source task/)

    const orphanSession = createSnapshot(
      { ...makeLists(), focusSessions: [makeFocusSession({ taskId: 'missing-task' })] },
      NOW,
    )
    expect(() => parseBackup(orphanSession)).toThrow(/missing task/)

    const duplicateSession = createSnapshot(
      { ...makeLists(), focusSessions: [makeFocusSession(), makeFocusSession()] },
      NOW,
    )
    expect(() => parseBackup(duplicateSession)).toThrow(/duplicate focus session ids/)
  })
})

describe('prototype v1 migration', () => {
  const legacy = {
    format: 'easyflow-backup',
    version: 1,
    exportedAt: '2026-12-16T03:00:00.000Z',
    tasks: [
      {
        id: 't1',
        title: 'Important not urgent',
        date: '2026-12-30',
        priority: 'Medium',
        project: 'Semester 4',
        done: false,
        quadrant: 'important',
        repeat: 'Weekly',
      },
      {
        id: 't2',
        title: 'Completed quick win',
        date: '2026-12-20',
        priority: 'Low',
        project: 'Personal',
        done: true,
        quadrant: 'quick',
        repeat: 'None',
      },
      {
        id: 't3',
        title: 'Fallback priority',
        date: 'not-a-date',
        priority: 'High',
        project: 'Unknown project',
      },
    ],
    notes: [
      { id: 'n1', title: 'Idea', body: 'A thought', tag: 'Project idea', updated: 'Today' },
      { id: 'n2', title: 'Misc', body: 'Other', tag: 'Unknown tag' },
    ],
    projects: [
      { name: 'Semester 4', description: 'Coursework', color: 'violet', icon: '✳' },
    ],
  }

  it('migrates tasks, notes, and projects into the production model', () => {
    const result = parseBackup(legacy, { now: NOW })

    expect(result.projects.map((project) => project.name)).toEqual([
      'Semester 4',
      'Unknown project',
    ])
    const semester = result.projects[0]!
    const unknown = result.projects[1]!

    const [important, quickWin, fallback] = result.tasks
    expect(important).toMatchObject({
      id: 't1',
      projectId: semester.id,
      dueDate: '2026-12-30',
      plannedFor: null,
      isImportant: true,
      urgencyOverride: false,
      repeatRule: 'weekly',
      completedAt: null,
      createdAt: NOW,
      updatedAt: NOW,
    })
    expect(quickWin).toMatchObject({
      projectId: null,
      dueDate: '2026-12-20',
      isImportant: false,
      urgencyOverride: true,
      repeatRule: 'none',
      completedAt: NOW,
    })
    expect(fallback).toMatchObject({
      id: 't3',
      projectId: unknown.id,
      dueDate: null,
      isImportant: true,
      urgencyOverride: null,
      repeatRule: 'none',
    })

    expect(result.notes[0]).toMatchObject({ id: 'n1', tag: 'Project idea', pinned: false })
    expect(result.notes[1]).toMatchObject({ id: 'n2', tag: 'Quick note' })
  })

  it('produces output that validates as a version 2 snapshot', () => {
    const migrated = parseBackup(legacy, { now: NOW })
    const snapshot = createSnapshot(migrated, NOW)
    expect(parseBackup(snapshot)).toEqual(migrated)
  })
})
