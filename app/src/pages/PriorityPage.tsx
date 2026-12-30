import { useState } from 'react'
import { useData } from '../data/data-context'
import { formatDueDate, toLocalISODate } from '../domain/date'
import {
  getQuadrantTasks,
  isTaskUrgent,
  QUADRANTS,
  type Quadrant,
} from '../domain/tasks'
import type { Task } from '../domain/types'
import { TaskFormDialog } from '../features/tasks/TaskFormDialog'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { PageHeader } from '../ui/PageHeader'
import styles from './PriorityPage.module.css'

const VISUAL_ORDER: Quadrant[] = ['do-first', 'schedule', 'quick-wins', 'later']
const QUADRANT_CLASS: Record<Quadrant, string> = {
  'do-first': styles.doFirst!,
  schedule: styles.schedule!,
  'quick-wins': styles.quickWins!,
  later: styles.later!,
}

interface TaskDialogState {
  task?: Task
}

export function PriorityPage() {
  const data = useData()
  const [taskDialog, setTaskDialog] = useState<TaskDialogState | null>(null)
  const today = toLocalISODate()

  return (
    <>
      <PageHeader
        eyebrow="Choose what matters"
        title="Priority"
        description="Important is yours to set. Urgent follows due dates and can be adjusted whenever you disagree."
        actions={<Button onClick={() => setTaskDialog({})}>New task</Button>}
      />

      <div className={styles.hint}>
        <Icon name="priority" size={18} />
        <p>
          <strong>Urgent</strong> means overdue, due today, or due tomorrow. Use Auto to
          follow the due date again after a manual override.
        </p>
      </div>

      <div className={styles.board}>
        {VISUAL_ORDER.map((quadrant) => {
          const meta = QUADRANTS[quadrant]
          const tasks = getQuadrantTasks(data.tasks, quadrant, today)
          const headingId = `quadrant-${quadrant}`
          return (
            <section
              key={quadrant}
              className={`${styles.quadrant} ${QUADRANT_CLASS[quadrant]}`}
              aria-labelledby={headingId}
            >
              <div className={styles.quadrantHeader}>
                <div>
                  <h2 id={headingId} className={styles.quadrantTitle}>
                    {meta.title}
                  </h2>
                  <p className={styles.quadrantSubtitle}>{meta.subtitle}</p>
                </div>
                <Badge tone="neutral">{tasks.length}</Badge>
              </div>

              {tasks.length > 0 ? (
                <ul className={styles.list}>
                  {tasks.map((task) => {
                    const urgent = isTaskUrgent(task, today)
                    return (
                      <li key={task.id} className={styles.item}>
                        <div className={styles.itemTop}>
                          <input
                            type="checkbox"
                            className={styles.checkbox}
                            checked={false}
                            onChange={() => data.toggleTaskComplete(task.id)}
                            aria-label={`Complete task: ${task.title}`}
                          />
                          <div className={styles.itemMain}>
                            <button
                              type="button"
                              className={styles.itemTitle}
                              onClick={() => setTaskDialog({ task })}
                              aria-label={`Edit task: ${task.title}`}
                            >
                              {task.title}
                            </button>
                            {task.dueDate && (
                              <span className={styles.itemMeta}>
                                Due {formatDueDate(task.dueDate, today)}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className={styles.toggles}>
                          <button
                            type="button"
                            className={`${styles.toggle}${task.isImportant ? ` ${styles.importantOn}` : ''}`}
                            aria-pressed={task.isImportant}
                            aria-label={`${task.isImportant ? 'Mark not important' : 'Mark important'}: ${task.title}`}
                            onClick={() =>
                              data.setTaskImportant(task.id, !task.isImportant)
                            }
                          >
                            <Icon name="star" size={13} />
                            Important
                          </button>
                          <button
                            type="button"
                            className={`${styles.toggle}${urgent ? ` ${styles.urgentOn}` : ''}`}
                            aria-pressed={urgent}
                            aria-label={`${urgent ? 'Mark not urgent' : 'Mark urgent'}: ${task.title}`}
                            onClick={() =>
                              data.setTaskUrgencyOverride(task.id, !urgent)
                            }
                          >
                            <Icon name="flame" size={13} />
                            Urgent
                          </button>
                          {task.urgencyOverride !== null && (
                            <button
                              type="button"
                              className={styles.autoButton}
                              aria-label={`Auto: use automatic urgency for ${task.title}`}
                              onClick={() => data.setTaskUrgencyOverride(task.id, null)}
                            >
                              Auto
                            </button>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className={styles.emptyQuadrant}>No open tasks here.</p>
              )}
            </section>
          )
        })}
      </div>

      {taskDialog && (
        <TaskFormDialog
          task={taskDialog.task ?? null}
          onClose={() => setTaskDialog(null)}
        />
      )}
    </>
  )
}
