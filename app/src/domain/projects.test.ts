import { describe, expect, it } from 'vitest'
import { getProjectProgress, isProjectColor, sortProjects } from './projects'
import type { Project, Task } from './types'

const STAMP = '2026-12-20T09:00:00.000Z'

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'project-1',
    name: 'Project',
    description: '',
    color: 'violet',
    archivedAt: null,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...overrides,
  }
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    projectId: 'project-1',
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
    createdAt: STAMP,
    updatedAt: STAMP,
    ...overrides,
  }
}

describe('project helpers', () => {
  it('validates project colours', () => {
    expect(isProjectColor('violet')).toBe(true)
    expect(isProjectColor('magenta')).toBe(false)
  })

  it('computes open, completed, and percentage progress', () => {
    const tasks = [
      makeTask({ id: 'a' }),
      makeTask({ id: 'b', completedAt: '2026-12-22T10:00:00.000Z' }),
      makeTask({ id: 'c', projectId: null }),
    ]
    expect(getProjectProgress('project-1', tasks)).toEqual({
      total: 2,
      completed: 1,
      open: 1,
      percent: 50,
    })
    expect(getProjectProgress('missing', tasks)).toEqual({
      total: 0,
      completed: 0,
      open: 0,
      percent: 0,
    })
  })

  it('sorts active projects alphabetically and archived projects last', () => {
    const projects = [
      makeProject({ id: 'z', name: 'Zeta' }),
      makeProject({ id: 'a', name: 'Alpha' }),
      makeProject({ id: 'b', name: 'Beta archived', archivedAt: STAMP }),
    ]
    expect(sortProjects(projects).map((project) => project.id)).toEqual(['a', 'z', 'b'])
  })
})
