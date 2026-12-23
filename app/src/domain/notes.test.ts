import { describe, expect, it } from 'vitest'
import { filterNotes, upsertNote } from './notes'
import type { Note } from './types'

const notes: Note[] = [
  {
    id: 'n1',
    title: 'Zebra plan',
    body: 'Study for exams',
    tag: 'Study note',
    pinned: false,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 'n2',
    title: 'Alpha idea',
    body: 'Campus routes',
    tag: 'Project idea',
    pinned: false,
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
  },
  {
    id: 'n3',
    title: 'Daily thought',
    body: 'Study break',
    tag: 'Personal',
    pinned: true,
    createdAt: '2026-12-03T10:00:00.000Z',
    updatedAt: '2026-12-05T10:00:00.000Z',
  },
]

describe('note filtering and sorting', () => {
  it('filters by category and case-insensitive content search', () => {
    expect(filterNotes(notes, { category: 'Project idea' }).map((note) => note.id)).toEqual(['n2'])
    expect(filterNotes(notes, { query: 'STUDY' }).map((note) => note.id)).toEqual(['n3', 'n1'])
    expect(
      filterNotes(notes, { query: 'campus', category: 'Project idea' }).map((note) => note.id),
    ).toEqual(['n2'])
  })

  it('keeps pinned notes first, then sorts by recency by default', () => {
    expect(filterNotes(notes).map((note) => note.id)).toEqual(['n3', 'n2', 'n1'])
  })

  it('sorts by title in either direction while keeping pinned notes first', () => {
    expect(filterNotes(notes, { sort: 'title-asc' }).map((note) => note.title)).toEqual([
      'Daily thought',
      'Alpha idea',
      'Zebra plan',
    ])
    expect(filterNotes(notes, { sort: 'title-desc' }).map((note) => note.title)).toEqual([
      'Daily thought',
      'Zebra plan',
      'Alpha idea',
    ])
  })

  it('replaces an existing note in place without duplicating ids', () => {
    const updated: Note = {
      ...notes[2]!,
      title: 'Daily thought revised',
      updatedAt: '2026-12-21T10:00:00.000Z',
    }
    const result = upsertNote(notes, updated)
    expect(result.filter((note) => note.id === 'n3')).toHaveLength(1)
    expect(result.find((note) => note.id === 'n3')?.title).toBe('Daily thought revised')
  })
})
