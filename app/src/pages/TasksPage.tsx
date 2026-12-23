import { useState } from 'react'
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

export function TasksPage() {
  const data = useData()
  const [searchParams, setSearchParams] = useSearchParams()
  const [taskDialog, setTaskDialog] = useState<TaskDialogState | null>(null)
  const today = toLocalISODate()

  const rawFilter = searchParams.get('filter')
  const filter: TaskFilter = TASK_FILTERS.some((item) => item.id === rawFilter)
    ? (rawFilter as TaskFilter)
    : 'all'
  const query = searchParams.get('q') ?? ''

  function updateParams(changes: { filter?: TaskFilter; q?: string }) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (changes.filter !== undefined) {
          if (changes.filter === 'all') next.delete('filter')
          else next.set('filter', changes.filter)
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
            onChange={(event) => updateParams({ q: event.target.value })}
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
              aria-label={`${item.label} (${counts[item.id]})`}
              onClick={() => updateParams({ filter: item.id })}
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
                onClick={() => updateParams({ filter: 'all', q: '' })}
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
          onClose={() => setTaskDialog(null)}
        />
      )}
    </>
  )
}
