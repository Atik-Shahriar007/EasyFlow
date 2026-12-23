import { useState } from 'react'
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

export function NotesPage() {
  const data = useData()
  const { notify } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [noteDialog, setNoteDialog] = useState<NoteDialogState | null>(null)
  const today = toLocalISODate()

  const rawCategory = searchParams.get('category')
  const category: NoteCategory = NOTE_CATEGORIES.includes(rawCategory as NoteCategory)
    ? (rawCategory as NoteCategory)
    : 'All notes'
  const rawSort = searchParams.get('sort')
  const sort: NoteSort = NOTE_SORTS.some((item) => item.id === rawSort)
    ? (rawSort as NoteSort)
    : 'recent'
  const query = searchParams.get('q') ?? ''

  function updateParams(changes: { category?: NoteCategory; sort?: NoteSort; q?: string }) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (changes.category !== undefined) {
          if (changes.category === 'All notes') next.delete('category')
          else next.set('category', changes.category)
        }
        if (changes.sort !== undefined) {
          if (changes.sort === 'recent') next.delete('sort')
          else next.set('sort', changes.sort)
        }
        if (changes.q !== undefined) {
          if (changes.q) next.set('q', changes.q)
          else next.delete('q')
        }
        return next
      },
      { replace: true },
    )
  }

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
            onChange={(event) => updateParams({ q: event.target.value })}
            placeholder="Find a note by title, content, or type"
          />
        </div>
        <div className={styles.sort}>
          <Select
            label="Sort notes"
            hideLabel
            value={sort}
            onChange={(event) => updateParams({ sort: event.target.value as NoteSort })}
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
            onClick={() => updateParams({ category: item })}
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
                onClick={() => updateParams({ category: 'All notes', sort: 'recent', q: '' })}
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
        <NoteFormDialog note={noteDialog.note ?? null} onClose={() => setNoteDialog(null)} />
      )}
    </>
  )
}
