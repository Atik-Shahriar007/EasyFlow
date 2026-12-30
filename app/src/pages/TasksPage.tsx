import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useData } from '../data/data-context'
import { toLocalISODate } from '../domain/date'
import {
  filterTasks,
  getTaskCounts,
  searchTasks,
  sortTasks,
  TASK_FILTERS,
  type TaskFilter,
} from '../domain/tasks'
import type { Task } from '../domain/types'
import { TaskFormDialog } from '../features/tasks/TaskFormDialog'
import { TaskRow } from '../features/tasks/TaskRow'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { TextInput } from '../ui/Field'
import { PageHeader } from '../ui/PageHeader'
import styles from './TasksPage.module.css'
import pageStyles from './pages.module.css'

interface TaskDialogState {
  task?: Task
}

function parseTaskParams(params: URLSearchParams): { filter: TaskFilter; query: string } {
  const rawFilter = params.get('filter')
  const filter: TaskFilter = TASK_FILTERS.some((item) => item.id === rawFilter)
    ? (rawFilter as TaskFilter)
    : 'all'
  return { filter, query: params.get('q') ?? '' }
}

export function TasksPage() {
  const data = useData()
  const [searchParams, setSearchParams] = useSearchParams()
  const [taskDialog, setTaskDialog] = useState<TaskDialogState | null>(null)
  const today = toLocalISODate()

  const [filter, setFilter] = useState<TaskFilter>(
    () => parseTaskParams(searchParams).filter,
  )
  const [query, setQuery] = useState(() => parseTaskParams(searchParams).query)
  const searchParamsString = searchParams.toString()
  const taskParam = searchParams.get('task')
  const newParam = searchParams.get('new')
  const handledDeepLinkRef = useRef<string | null>(null)

  useEffect(() => {
    const next = new URLSearchParams()
    if (filter !== 'all') next.set('filter', filter)
    if (query) next.set('q', query)
    const currentParams = new URLSearchParams(searchParamsString)
    const deepTask = currentParams.get('task')
    const deepNew = currentParams.get('new')
    if (deepTask) next.set('task', deepTask)
    if (deepNew) next.set('new', deepNew)
    const nextString = next.toString()
    if (nextString !== searchParamsString) {
      setSearchParams(next, { replace: true })
    }
  }, [filter, query, searchParamsString, setSearchParams])

  useEffect(() => {
    const key = newParam === '1' ? 'new' : taskParam ? `task:${taskParam}` : null
    if (!key) {
      handledDeepLinkRef.current = null
      return
    }
    if (handledDeepLinkRef.current === key) return
    if (newParam === '1') {
      handledDeepLinkRef.current = key
      // Synchronising dialog visibility with a deep-link URL parameter.
      // oxlint-disable-next-line react/set-state-in-effect
      setTaskDialog({})
      return
    }
    const target = data.tasks.find((task) => task.id === taskParam)
    if (target) {
      handledDeepLinkRef.current = key
      // oxlint-disable-next-line react/set-state-in-effect
      setTaskDialog({ task: target })
    }
  }, [taskParam, newParam, data.tasks])

  function closeTaskDialog() {
    const key = newParam === '1' ? 'new' : taskParam ? `task:${taskParam}` : null
    // Keep the deep-link key suppressed until the URL params actually clear;
    // data updates during save can re-run the sync effect while params are stale.
    handledDeepLinkRef.current = key
    setTaskDialog(null)
    if (key) {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.delete('task')
          next.delete('new')
          return next
        },
        { replace: true },
      )
    }
  }

  useEffect(() => {
    function handlePopState() {
      const parsed = parseTaskParams(new URLSearchParams(window.location.search))
      setFilter(parsed.filter)
      setQuery(parsed.query)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const counts = getTaskCounts(data.tasks, today)
  const baseTasks = filterTasks(data.tasks, filter, today)
  const searchedTasks = searchTasks(baseTasks, query, data.projects)
  const visibleTasks = sortTasks(searchedTasks, today)
  const hasAnyTasks = data.tasks.length > 0
  const hasActiveFilters = filter !== 'all' || query.trim() !== ''

  return (
    <>
      <PageHeader
        eyebrow="Capture and review"
        title="Tasks"
        description="Keep every task with its due date, importance, and project in one calm list."
        actions={<Button onClick={() => setTaskDialog({})}>New task</Button>}
      />

      <div className={styles.toolbar}>
        <div className={styles.search}>
          <TextInput
            label="Search tasks"
            hideLabel
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tasks, details, or projects"
          />
        </div>
        <div className={styles.filters} role="group" aria-label="Filter tasks">
          {TASK_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`${styles.filterButton}${filter === item.id ? ` ${styles.selected}` : ''}`}
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
              <span className={styles.count} aria-hidden="true">
                {counts[item.id]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <p className={styles.status} role="status">
        Showing {visibleTasks.length} of {data.tasks.length} tasks
      </p>

      <section className={pageStyles.panel} aria-label="Task list">
        {visibleTasks.length > 0 ? (
          <ul className={pageStyles.list}>
            {visibleTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                today={today}
                onEdit={(target) => setTaskDialog({ task: target })}
              />
            ))}
          </ul>
        ) : hasAnyTasks && hasActiveFilters ? (
          <EmptyState
            icon="search"
            title="No tasks match these views"
            description="Try another filter or clear the search to see everything again."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setFilter('all')
                  setQuery('')
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon="tasks"
            title="Your task list is empty"
            description="Capture the next thing you need to do. Everything stays in this browser."
          />
        )}
      </section>

      {taskDialog && (
        <TaskFormDialog
          task={taskDialog.task ?? null}
          onClose={closeTaskDialog}
        />
      )}
    </>
  )
}
