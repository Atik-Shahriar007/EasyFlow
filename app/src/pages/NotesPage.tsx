import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { cx } from '../lib/cx'
import { useData } from '../data/data-context'
import { formatDueDate, localDateOfTimestamp, toLocalISODate } from '../domain/date'
import {
  filterNotes,
  NOTE_CATEGORIES,
  NOTE_SORTS,
  type NoteCategory,
  type NoteSort,
} from '../domain/notes'
import type { Note } from '../domain/types'
import { NoteFormDialog } from '../features/notes/NoteFormDialog'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { Select, TextInput } from '../ui/Field'
import { Icon } from '../ui/Icon'
import { Menu, type MenuItem } from '../ui/Menu'
import { PageHeader } from '../ui/PageHeader'
import { useToast } from '../ui/toast-context'
import styles from './NotesPage.module.css'
import pageStyles from './pages.module.css'

interface NoteDialogState {
  note?: Note
}

function parseNoteParams(params: URLSearchParams): {
  category: NoteCategory
  sort: NoteSort
  query: string
} {
  const rawCategory = params.get('category')
  const category: NoteCategory = NOTE_CATEGORIES.includes(rawCategory as NoteCategory)
    ? (rawCategory as NoteCategory)
    : 'All notes'
  const rawSort = params.get('sort')
  const sort: NoteSort = NOTE_SORTS.some((item) => item.id === rawSort)
    ? (rawSort as NoteSort)
    : 'recent'
  return { category, sort, query: params.get('q') ?? '' }
}

export function NotesPage() {
  const data = useData()
  const { notify } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [noteDialog, setNoteDialog] = useState<NoteDialogState | null>(null)
  const today = toLocalISODate()

  const [category, setCategory] = useState<NoteCategory>(
    () => parseNoteParams(searchParams).category,
  )
  const [sort, setSort] = useState<NoteSort>(() => parseNoteParams(searchParams).sort)
  const [query, setQuery] = useState(() => parseNoteParams(searchParams).query)
  const searchParamsString = searchParams.toString()
  const noteParam = searchParams.get('note')
  const newParam = searchParams.get('new')
  const handledDeepLinkRef = useRef<string | null>(null)

  useEffect(() => {
    const next = new URLSearchParams()
    if (category !== 'All notes') next.set('category', category)
    if (sort !== 'recent') next.set('sort', sort)
    if (query) next.set('q', query)
    const currentParams = new URLSearchParams(searchParamsString)
    const deepNote = currentParams.get('note')
    const deepNew = currentParams.get('new')
    if (deepNote) next.set('note', deepNote)
    if (deepNew) next.set('new', deepNew)
    const nextString = next.toString()
    if (nextString !== searchParamsString) {
      setSearchParams(next, { replace: true })
    }
  }, [category, sort, query, searchParamsString, setSearchParams])

  useEffect(() => {
    const key = newParam === '1' ? 'new' : noteParam ? `note:${noteParam}` : null
    if (!key) {
      handledDeepLinkRef.current = null
      return
    }
    if (handledDeepLinkRef.current === key) return
    if (newParam === '1') {
      handledDeepLinkRef.current = key
      // Synchronising dialog visibility with a deep-link URL parameter.
      // oxlint-disable-next-line react/set-state-in-effect
      setNoteDialog({})
      return
    }
    const target = data.notes.find((note) => note.id === noteParam)
    if (target) {
      handledDeepLinkRef.current = key
      // oxlint-disable-next-line react/set-state-in-effect
      setNoteDialog({ note: target })
    }
  }, [noteParam, newParam, data.notes])

  function closeNoteDialog() {
    const key = newParam === '1' ? 'new' : noteParam ? `note:${noteParam}` : null
    handledDeepLinkRef.current = key
    setNoteDialog(null)
    if (key) {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.delete('note')
          next.delete('new')
          return next
        },
        { replace: true },
      )
    }
  }

  useEffect(() => {
    function handlePopState() {
      const parsed = parseNoteParams(new URLSearchParams(window.location.search))
      setCategory(parsed.category)
      setSort(parsed.sort)
      setQuery(parsed.query)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const visibleNotes = filterNotes(data.notes, { query, category, sort })
  const hasAnyNotes = data.notes.length > 0
  const hasActiveFilters = category !== 'All notes' || query.trim() !== '' || sort !== 'recent'

  function deleteNote(note: Note) {
    data.deleteNote(note.id)
    notify('Note deleted.', {
      action: { label: 'Undo', onClick: () => data.restoreNote(note) },
    })
  }

  function noteMenu(note: Note): MenuItem[] {
    return [
      { id: 'edit', label: 'Edit note', icon: 'edit', onSelect: () => setNoteDialog({ note }) },
      {
        id: 'pin',
        label: note.pinned ? 'Unpin note' : 'Pin note',
        icon: 'star',
        onSelect: () => data.toggleNotePin(note.id),
      },
      {
        id: 'delete',
        label: 'Delete note',
        icon: 'trash',
        tone: 'danger',
        onSelect: () => deleteNote(note),
      },
    ]
  }

  return (
    <>
      <PageHeader
        eyebrow="Thoughts, kept close"
        title="Notes"
        description="Write down ideas, meeting notes, and references without creating a workspace."
        actions={<Button onClick={() => setNoteDialog({})}>New note</Button>}
      />

      <div className={styles.toolbar}>
        <div className={styles.search}>
          <TextInput
            label="Search notes"
            hideLabel
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a note by title, content, or type"
          />
        </div>
        <div className={styles.sort}>
          <Select
            label="Sort notes"
            hideLabel
            value={sort}
            onChange={(event) => setSort(event.target.value as NoteSort)}
          >
            {NOTE_SORTS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className={styles.categories} role="group" aria-label="Filter notes by type">
        {NOTE_CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            className={cx(styles.categoryButton, category === item && styles.selected)}
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <p className={styles.status} role="status">
        Showing {visibleNotes.length} of {data.notes.length} notes
      </p>

      {visibleNotes.length > 0 ? (
        <ul className={styles.grid}>
          {visibleNotes.map((note) => (
            <li key={note.id}>
              <article className={cx(styles.card, note.pinned && styles.pinned)}>
                <div className={styles.cardTop}>
                  <Badge tone="neutral">{note.tag}</Badge>
                  <button
                    type="button"
                    className={cx(styles.pinButton, note.pinned && styles.pinActive)}
                    aria-pressed={note.pinned}
                    aria-label={
                      note.pinned ? `Unpin note: ${note.title}` : `Pin note: ${note.title}`
                    }
                    onClick={() => data.toggleNotePin(note.id)}
                  >
                    <Icon name="star" size={16} />
                  </button>
                </div>
                <button
                  type="button"
                  className={styles.titleButton}
                  onClick={() => setNoteDialog({ note })}
                  aria-label={`Edit note: ${note.title}`}
                >
                  {note.title}
                </button>
                {note.body && <p className={styles.body}>{note.body}</p>}
                <div className={styles.footer}>
                  <span className={styles.edited}>
                    Edited {formatDueDate(localDateOfTimestamp(note.updatedAt), today)}
                  </span>
                  <Menu label={`Note actions: ${note.title}`} items={noteMenu(note)} />
                </div>
              </article>
            </li>
          ))}
        </ul>
      ) : hasAnyNotes && hasActiveFilters ? (
        <section className={pageStyles.panel}>
          <EmptyState
            icon="search"
            title="No notes match these filters"
            description="Try another type or clear the search to see all notes."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                setCategory('All notes')
                setSort('recent')
                setQuery('')
              }}
              >
                Clear filters
              </Button>
            }
          />
        </section>
      ) : (
        <section className={pageStyles.panel}>
          <EmptyState
            icon="notes"
            title="No notes yet"
            description="Capture a thought, a meeting note, or an idea before it slips away. Notes stay in this browser."
            action={
              <Button variant="secondary" onClick={() => setNoteDialog({})}>
                Capture a thought
              </Button>
            }
          />
        </section>
      )}

      {noteDialog && (
        <NoteFormDialog note={noteDialog.note ?? null} onClose={closeNoteDialog} />
      )}
    </>
  )
}
