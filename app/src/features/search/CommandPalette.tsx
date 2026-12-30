import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import { useData } from '../../data/data-context'
import { toLocalISODate } from '../../domain/date'
import { cx } from '../../lib/cx'
import { Icon } from '../../ui/Icon'
import { buildPaletteGroups, type PaletteItem } from './paletteItems'
import styles from './CommandPalette.module.css'

export interface CommandPaletteProps {
  onClose: () => void
  onShowShortcuts: () => void
}

export function CommandPalette({ onClose, onShowShortcuts }: CommandPaletteProps) {
  const data = useData()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const onCloseRef = useRef(onClose)
  const listboxId = useId()
  const today = toLocalISODate()

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    inputRef.current?.focus()

    function handleGlobalKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onCloseRef.current()
      }
    }
    document.addEventListener('keydown', handleGlobalKeyDown)
    return () => {
      document.removeEventListener('keydown', handleGlobalKeyDown)
      document.body.style.overflow = previousOverflow
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
  }, [])

  const groups = useMemo(
    () =>
      buildPaletteGroups(
        { tasks: data.tasks, notes: data.notes, projects: data.projects },
        query,
        today,
      ),
    [data.tasks, data.notes, data.projects, query, today],
  )
  const flat = useMemo(() => groups.flatMap((group) => group.items), [groups])
  const indexById = useMemo(
    () => new Map(flat.map((item, index) => [item.id, index])),
    [flat],
  )
  const safeIndex = flat.length === 0 ? -1 : Math.min(activeIndex, flat.length - 1)
  const activeItem = safeIndex >= 0 ? flat[safeIndex] : undefined
  const activeId = activeItem ? `palette-option-${activeItem.id}` : undefined

  useEffect(() => {
    if (!activeId) return
    const element = document.getElementById(activeId)
    if (element && typeof element.scrollIntoView === 'function') {
      element.scrollIntoView({ block: 'nearest' })
    }
  }, [activeId])

  function selectItem(item: PaletteItem) {
    if (item.kind === 'action' && item.action) {
      switch (item.action) {
        case 'new-task':
          navigate('/tasks?new=1')
          break
        case 'new-note':
          navigate('/notes?new=1')
          break
        case 'new-project':
          navigate('/projects?new=1')
          break
        case 'go-today':
          navigate('/')
          break
        case 'go-tasks':
          navigate('/tasks')
          break
        case 'go-notes':
          navigate('/notes')
          break
        case 'go-projects':
          navigate('/projects')
          break
        case 'go-priority':
          navigate('/priority')
          break
        case 'go-focus':
          navigate('/focus')
          break
        case 'go-settings':
          navigate('/settings')
          break
        case 'shortcuts':
          onShowShortcuts()
          return
      }
    } else if (item.kind === 'task' && item.taskId) {
      navigate(`/tasks?task=${encodeURIComponent(item.taskId)}`)
    } else if (item.kind === 'note' && item.noteId) {
      navigate(`/notes?note=${encodeURIComponent(item.noteId)}`)
    } else if (item.kind === 'project' && item.projectId) {
      navigate(`/projects/${encodeURIComponent(item.projectId)}`)
    }
    onClose()
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (flat.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((safeIndex + 1) % flat.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((safeIndex - 1 + flat.length) % flat.length)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(flat.length - 1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (activeItem) selectItem(activeItem)
    } else if (event.key === 'Tab') {
      event.preventDefault()
    }
  }

  function handleContainerKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Tab') {
      event.preventDefault()
      inputRef.current?.focus()
    }
  }

  return createPortal(
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current()
      }}
    >
      <section
        ref={containerRef}
        className={styles.palette}
        role="dialog"
        aria-modal="true"
        aria-label="Search and commands"
        onKeyDown={handleContainerKeyDown}
      >
        <div className={styles.inputRow}>
          <Icon name="search" size={18} />
          <input
            ref={inputRef}
            className={styles.input}
            role="combobox"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            aria-label="Search tasks, notes, projects, and commands"
            placeholder="Search tasks, notes, and commands…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={handleInputKeyDown}
            autoFocus
          />
          <kbd className={styles.escHint}>Esc</kbd>
        </div>

        <div id={listboxId} role="listbox" aria-label="Search results" className={styles.results}>
          {groups.length === 0 ? (
            <p className={styles.empty}>No matching tasks, notes, projects, or commands.</p>
          ) : (
            groups.map((group) => {
              const groupHeadingId = `${listboxId}-${group.id}`
              return (
                <div
                  key={group.id}
                  role="group"
                  aria-labelledby={groupHeadingId}
                  className={styles.group}
                >
                  <div id={groupHeadingId} className={styles.groupLabel}>
                    {group.label}
                  </div>
                  {group.items.map((item) => {
                    const index = indexById.get(item.id) ?? 0
                    const selected = index === safeIndex
                    return (
                      <button
                        key={item.id}
                        id={`palette-option-${item.id}`}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        tabIndex={-1}
                        className={cx(styles.option, selected && styles.optionActive)}
                        onMouseMove={() => setActiveIndex(index)}
                        onClick={() => selectItem(item)}
                      >
                        <span className={styles.optionIcon} aria-hidden="true">
                          <Icon name={item.icon} size={16} />
                        </span>
                        <span className={styles.optionCopy}>
                          <b>{item.label}</b>
                          {item.detail && <small>{item.detail}</small>}
                        </span>
                        {item.kind !== 'action' && (
                          <span className={styles.kind}>{item.kind}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })
          )}
        </div>

        <div className={styles.footer} aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>↵</kbd> select
          </span>
          <span>
            <kbd>Esc</kbd> close
          </span>
        </div>
      </section>
    </div>,
    document.body,
  )
}
