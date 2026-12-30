import { useState } from 'react'
import { useData } from '../data/data-context'
import { formatDueDate, formatLongDate, formatShortDate, toLocalISODate } from '../domain/date'
import { filterTasks, getUpcomingGroups, sortTasks } from '../domain/tasks'
import {
  formatDuration,
  getTodayFocusSeconds,
  getWeeklyStats,
} from '../domain/stats'
import type { Task } from '../domain/types'
import { TaskFormDialog } from '../features/tasks/TaskFormDialog'
import { TaskRow } from '../features/tasks/TaskRow'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { PageHeader } from '../ui/PageHeader'
import styles from './TodayPage.module.css'
import pageStyles from './pages.module.css'

interface TaskDialogState {
  task?: Task
  plannedFor?: string | null
}

export function TodayPage() {
  const data = useData()
  const [taskDialog, setTaskDialog] = useState<TaskDialogState | null>(null)
  const today = toLocalISODate()

  const todayTasks = sortTasks(filterTasks(data.tasks, 'today', today), today)
  const completedToday = todayTasks.filter((task) => task.completedAt !== null).length
  const openToday = todayTasks.filter((task) => task.completedAt === null)
  const progress =
    todayTasks.length === 0 ? 0 : Math.round((completedToday / todayTasks.length) * 100)
  const upcomingGroups = getUpcomingGroups(data.tasks, today)
  const weeklyStats = getWeeklyStats(data.tasks, data.focusSessions, today)
  const todayFocusSeconds = getTodayFocusSeconds(data.focusSessions, today)

  const dateLabel = formatLongDate(today)

  const summary =
    openToday.length === 0
      ? 'Nothing open for today'
      : `${openToday.length} ${openToday.length === 1 ? 'task' : 'tasks'} open today`

  return (
    <>
      <PageHeader
        eyebrow={dateLabel}
        title="Today"
        description={`${summary}. Keep the list short and the next step visible.`}
        actions={<Button onClick={() => setTaskDialog({})}>New task</Button>}
      />

      <section className={styles.statsStrip} aria-label="Weekly summary">
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Completed this week</span>
          <strong className={styles.statValue}>{weeklyStats.completedTasks}</strong>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Focus this week</span>
          <strong className={styles.statValue}>{formatDuration(weeklyStats.focusSeconds)}</strong>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Focus today</span>
          <strong className={styles.statValue}>{formatDuration(todayFocusSeconds)}</strong>
        </div>
      </section>

      <section className={pageStyles.panel} aria-labelledby="today-plan-heading">
        <div className={pageStyles.panelHeader}>
          <div className={pageStyles.panelTitleRow}>
            <h2 id="today-plan-heading" className={pageStyles.panelTitle}>
              Today&apos;s plan
            </h2>
            <Badge tone="neutral">{openToday.length} open</Badge>
          </div>
          <p className={pageStyles.panelMeta}>
            Planned for today, due today, or overdue
          </p>
        </div>
        <div className={styles.progressRow}>
          <div
            className={`${pageStyles.progressTrack} ${styles.progressTrack}`}
            role="progressbar"
            aria-label="Tasks completed today"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <span className={pageStyles.progressBar} style={{ width: `${progress}%` }} />
          </div>
          <span className={styles.progressText}>
            {completedToday} of {todayTasks.length} done
          </span>
        </div>
        {todayTasks.length > 0 ? (
          <ul className={pageStyles.list}>
            {todayTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                today={today}
                onEdit={(target) => setTaskDialog({ task: target })}
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="today"
            title="Nothing planned for today"
            description="Add a task, or plan one from the upcoming list below. Overdue items also appear here."
            action={
              <Button
                variant="secondary"
                onClick={() => setTaskDialog({ plannedFor: today })}
              >
                Add a task for today
              </Button>
            }
          />
        )}
      </section>

      <h2 className={pageStyles.sectionTitle}>Next 7 days</h2>
      <p className={pageStyles.sectionSubtitle}>
        Planned and due work for the week ahead. Tasks beyond seven days stay in Tasks.
      </p>
      {upcomingGroups.length > 0 ? (
        <div className={styles.agenda}>
          {upcomingGroups.map((group) => {
            const relative = formatDueDate(group.date, today)
            const isRelative = ['Today', 'Tomorrow', 'Yesterday'].includes(relative)
            return (
              <section
                key={group.date}
                className={styles.dayGroup}
                aria-label={`Upcoming tasks for ${formatShortDate(group.date)}`}
              >
                <div className={styles.dayHeader}>
                  <h3 className={styles.dayTitle}>
                    {isRelative ? relative : formatShortDate(group.date)}
                  </h3>
                  {isRelative && (
                    <span className={styles.dayDate}>{formatShortDate(group.date)}</span>
                  )}
                </div>
                <ul className={pageStyles.list}>
                  {group.tasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      today={today}
                      onEdit={(target) => setTaskDialog({ task: target })}
                    />
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      ) : (
        <p className={styles.quiet}>Nothing scheduled in the next 7 days.</p>
      )}

      {taskDialog && (
        <TaskFormDialog
          task={taskDialog.task ?? null}
          initialPlannedFor={taskDialog.plannedFor ?? null}
          onClose={() => setTaskDialog(null)}
        />
      )}
    </>
  )
}
