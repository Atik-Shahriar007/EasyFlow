import { useData } from '../../data/data-context'
import { addLocalDays, formatDueDate } from '../../domain/date'
import { formatDuration, getFocusSecondsForTask } from '../../domain/stats'
import { isTaskOpen, isTaskOverdue } from '../../domain/tasks'
import type { Task } from '../../domain/types'
import { Badge } from '../../ui/Badge'
import { Icon } from '../../ui/Icon'
import { Menu, type MenuItem } from '../../ui/Menu'
import { useToast } from '../../ui/toast-context'
import styles from './TaskRow.module.css'

export interface TaskRowProps {
  task: Task
  today: string
  onEdit: (task: Task) => void
}

export function TaskRow({ task, today, onEdit }: TaskRowProps) {
  const data = useData()
  const { notify } = useToast()
  const open = isTaskOpen(task)
  const overdue = isTaskOverdue(task, today)
  const focusedSeconds = getFocusSecondsForTask(data.focusSessions, task.id)
  const project = task.projectId
    ? data.projects.find((candidate) => candidate.id === task.projectId)
    : undefined

  const items: MenuItem[] = [
    { id: 'edit', label: 'Edit task', icon: 'edit', onSelect: () => onEdit(task) },
  ]
  if (open) {
    if (task.plannedFor === today) {
      items.push({
        id: 'unplan',
        label: "Remove from today's plan",
        icon: 'calendar',
        onSelect: () => {
          data.setTaskPlannedFor(task.id, null)
          notify('Removed from today.')
        },
      })
    } else {
      items.push({
        id: 'plan',
        label: 'Plan for today',
        icon: 'calendar',
        onSelect: () => {
          data.setTaskPlannedFor(task.id, today)
          notify('Planned for today.')
        },
      })
    }
    const tomorrow = addLocalDays(today, 1)
    if (task.plannedFor === tomorrow) {
      items.push({
        id: 'unplan-tomorrow',
        label: "Remove from tomorrow's plan",
        icon: 'calendar',
        onSelect: () => {
          data.setTaskPlannedFor(task.id, null)
          notify('Removed from tomorrow.')
        },
      })
    } else {
      items.push({
        id: 'plan-tomorrow',
        label: 'Plan for tomorrow',
        icon: 'calendar',
        onSelect: () => {
          data.setTaskPlannedFor(task.id, tomorrow)
          notify('Planned for tomorrow.')
        },
      })
    }
    if (task.repeatRule !== 'none') {
      items.push({
        id: 'skip',
        label: 'Skip to next occurrence',
        icon: 'repeat',
        onSelect: () => {
          data.skipTaskOccurrence(task.id)
          notify('Moved to the next occurrence.')
        },
      })
      items.push({
        id: 'stop-repeat',
        label: 'Stop repeating',
        icon: 'close',
        onSelect: () => {
          data.setTaskRepeatRule(task.id, 'none')
          notify('Repeating stopped.')
        },
      })
    }
  }
  items.push({
    id: 'delete',
    label: 'Delete task',
    icon: 'trash',
    tone: 'danger',
    onSelect: () => {
      data.deleteTask(task.id)
      notify('Task deleted.', {
        action: { label: 'Undo', onClick: () => data.restoreTask(task) },
      })
    },
  })

  return (
    <li className={`${styles.row}${open ? '' : ` ${styles.completed}`}`}>
      <input
        type="checkbox"
        className={styles.checkbox}
        checked={!open}
        onChange={() => data.toggleTaskComplete(task.id)}
        aria-label={open ? `Complete task: ${task.title}` : `Mark incomplete: ${task.title}`}
      />
      <div className={styles.main}>
        <button
          type="button"
          className={styles.titleButton}
          onClick={() => onEdit(task)}
          aria-label={`Edit task: ${task.title}`}
        >
          {task.title}
        </button>
        {task.details && <p className={styles.details}>{task.details}</p>}
        <div className={styles.meta}>
          {overdue && <Badge tone="danger">Overdue</Badge>}
          {task.isImportant && open && (
            <Badge tone="accent">
              <Icon name="star" size={12} />
              Important
            </Badge>
          )}
          {task.dueDate && (
            <span className={`${styles.chip}${overdue ? ` ${styles.overdueChip}` : ''}`}>
              <Icon name="calendar" size={14} />
              {formatDueDate(task.dueDate, today)}
            </span>
          )}
          {task.plannedFor && (
            <span className={styles.chip}>
              <Icon name="today" size={14} />
              {task.plannedFor === today
                ? 'Planned today'
                : `Planned ${formatDueDate(task.plannedFor, today)}`}
            </span>
          )}
          {project && (
            <span className={styles.chip}>
              <span className={`${styles.dot} ${styles[project.color]}`} aria-hidden="true" />
              {project.name}
            </span>
          )}
          {task.repeatRule !== 'none' && (
            <span className={styles.chip}>
              <Icon name="repeat" size={14} />
              {task.repeatRule === 'weekly' ? 'Weekly' : 'Monthly'}
            </span>
          )}
          {(task.estimateMinutes != null || focusedSeconds > 0) && (
            <span className={styles.chip}>
              {task.estimateMinutes != null && focusedSeconds > 0
                ? `${formatDuration(focusedSeconds)} of ${task.estimateMinutes} min focused`
                : task.estimateMinutes != null
                  ? `${task.estimateMinutes} min estimate`
                  : `${formatDuration(focusedSeconds)} focused`}
            </span>
          )}
        </div>
      </div>
      <div className={styles.actions}>
        <Menu label={`Task actions: ${task.title}`} items={items} />
      </div>
    </li>
  )
}
