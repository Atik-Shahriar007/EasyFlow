import { describe, expect, it } from 'vitest'
import {
  noteDraftSchema,
  projectDraftSchema,
  taskDraftSchema,
  toFieldErrors,
} from './validation'
import { isProjectNameTaken } from './projects'
import type { Project } from './types'

const validTask = {
  title: '  Write the brief  ',
  details: '',
  dueDate: '2026-12-24',
  plannedFor: null,
  isImportant: true,
  urgencyOverride: null,
  estimateMinutes: 30,
  repeatRule: 'none' as const,
  projectId: null,
}

describe('form validation schemas', () => {
  it('trims task titles and accepts valid drafts', () => {
    const result = taskDraftSchema.safeParse(validTask)
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.title).toBe('Write the brief')
  })

  it('rejects empty titles, impossible dates, and out-of-range estimates', () => {
    const empty = taskDraftSchema.safeParse({ ...validTask, title: '   ' })
    expect(empty.success).toBe(false)
    if (!empty.success) expect(toFieldErrors(empty.error).title).toBeTruthy()

    const badDate = taskDraftSchema.safeParse({ ...validTask, dueDate: '2026-02-30' })
    expect(badDate.success).toBe(false)

    const badEstimate = taskDraftSchema.safeParse({ ...validTask, estimateMinutes: 0 })
    expect(badEstimate.success).toBe(false)
  })

  it('validates note and project drafts', () => {
    expect(noteDraftSchema.safeParse({ title: 'Idea', body: 'Body', tag: 'Personal' }).success).toBe(true)
    expect(noteDraftSchema.safeParse({ title: '', body: '', tag: 'Personal' }).success).toBe(false)
    expect(projectDraftSchema.safeParse({ name: 'Semester 4', description: '', color: 'green' }).success).toBe(true)
    expect(projectDraftSchema.safeParse({ name: '', description: '', color: 'pink' }).success).toBe(false)
  })

  it('detects duplicate project names case-insensitively, ignoring the edited project', () => {
    const projects: Project[] = [
      {
        id: 'p1',
        name: 'Semester 4',
        description: '',
        color: 'violet',
        archivedAt: null,
        createdAt: '2026-12-23T12:00:00.000Z',
        updatedAt: '2026-12-23T12:00:00.000Z',
      },
    ]
    expect(isProjectNameTaken(projects, '  semester 4 ')).toBe(true)
    expect(isProjectNameTaken(projects, 'Other')).toBe(false)
    expect(isProjectNameTaken(projects, 'semester 4', 'p1')).toBe(false)
  })
})
