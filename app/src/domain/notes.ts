import type { Note, NoteTag } from './types'

export const NOTE_TAGS: NoteTag[] = [
  'Quick note',
  'Project idea',
  'Personal',
  'Study note',
]

export const NOTE_CATEGORIES: ('All notes' | NoteTag)[] = ['All notes', ...NOTE_TAGS]

export type NoteCategory = 'All notes' | NoteTag
export type NoteSort = 'recent' | 'title-asc' | 'title-desc'

export const NOTE_SORTS: { id: NoteSort; label: string }[] = [
  { id: 'recent', label: 'Recently edited' },
  { id: 'title-asc', label: 'Title A–Z' },
  { id: 'title-desc', label: 'Title Z–A' },
]

export function isNoteTag(value: string): value is NoteTag {
  return (NOTE_TAGS as string[]).includes(value)
}

export function filterNotes(
  notes: Note[],
  options: { query?: string; category?: NoteCategory; sort?: NoteSort } = {},
): Note[] {
  const { query = '', category = 'All notes', sort = 'recent' } = options
  const normalisedQuery = query.trim().toLowerCase()

  const result = notes.filter((note) => {
    const matchesCategory = category === 'All notes' || note.tag === category
    const matchesQuery =
      !normalisedQuery ||
      `${note.title} ${note.body} ${note.tag}`.toLowerCase().includes(normalisedQuery)
    return matchesCategory && matchesQuery
  })

  return result.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    if (sort === 'title-asc') return a.title.localeCompare(b.title)
    if (sort === 'title-desc') return b.title.localeCompare(a.title)
    return b.updatedAt.localeCompare(a.updatedAt)
  })
}

/** Insert or replace a note, updating its recency order. */
export function upsertNote(notes: Note[], note: Note): Note[] {
  return [note, ...notes.filter((existing) => existing.id !== note.id)]
}
