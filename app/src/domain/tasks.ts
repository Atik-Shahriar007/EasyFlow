import { addLocalDays, localDateOfTimestamp, nextRecurringDate } from './date'
import type { Project, RepeatRule, Task } from './types'

export const URGENCY_WINDOW_DAYS = 1

export type Quadrant = 'do-first' | 'quick-wins' | 'schedule' | 'later'

export const QUADRANT_ORDER: Quadrant[] = ['do-first', 'quick-wins', 'schedule', 'later']

export const QUADRANTS: Record<
  Quadrant,
  { title: string; subtitle: string }
> = {
  'do-first': { title: 'Do first', subtitle: 'Important and urgent' },
  'quick-wins': { title: 'Quick wins', subtitle: 'Urgent, not important' },
  schedule: { title: 'Schedule', subtitle: 'Important, not urgent' },
  later: { title: 'Later', subtitle: 'Neither urgent nor important' },
}

export type TaskFilter = 'all' | 'today' | 'upcoming' | 'completed' | 'overdue'

export const TASK_FILTERS: { id: TaskFilter; label: string }[] = [
  { id: 'all', label: 'All tasks' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'overdue', label: 'Overdue' },
]

export function isTaskOpen(task: Task): boolean {
  return task.completedAt === null
}

export function isTaskOverdue(task: Task, today: string): boolean {
  return task.completedAt === null && task.dueDate !== null && task.dueDate < today
}

/** Automatic urgency rule for a due date: overdue, today, or tomorrow. */
export function isDueDateUrgent(dueDate: string | null, today: string): boolean {
  if (dueDate === null) return false
  return dueDate <= addLocalDays(today, URGENCY_WINDOW_DAYS)
}

/**
 * Effective urgency. A manual override always wins; otherwise a task is urgent
 * when it is open and due today, today + 1 day, or already overdue.
 */
export function isTaskUrgent(task: Task, today: string): boolean {
  if (task.completedAt !== null) return false
  if (task.urgencyOverride !== null) return task.urgencyOverride
  return isDueDateUrgent(task.dueDate, today)
}

export function getQuadrant(task: Task, today: string): Quadrant {
  const important = task.isImportant
  const urgent = isTaskUrgent(task, today)
  if (important && urgent) return 'do-first'
  if (important && !urgent) return 'schedule'
  if (!important && urgent) return 'quick-wins'
  return 'later'
}

/** Open tasks planned for today, plus anything due today or overdue. */
export function isInTodayList(task: Task, today: string): boolean {
  if (task.completedAt !== null) return false
  if (task.plannedFor === today) return true
  return task.dueDate !== null && task.dueDate <= today
}

export function isUpcomingTask(task: Task, today: string): boolean {
  if (task.completedAt !== null) return false
  if (isInTodayList(task, today)) return false
  const plannedFuture = task.plannedFor !== null && task.plannedFor > today
  const dueFuture = task.dueDate !== null && task.dueDate > today
  return plannedFuture || dueFuture
}

export function matchesTaskFilter(task: Task, filter: TaskFilter, today: string): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'today':
      return isInTodayList(task, today) ||
        (task.completedAt !== null && localDateOfTimestamp(task.completedAt) === today)
    case 'upcoming':
      return isUpcomingTask(task, today)
    case 'completed':
      return task.completedAt !== null
    case 'overdue':
      return isTaskOverdue(task, today)
  }
}

export function filterTasks(tasks: Task[], filter: TaskFilter, today: string): Task[] {
  return tasks.filter((task) => matchesTaskFilter(task, filter, today))
}

export function getTaskCounts(tasks: Task[], today: string): Record<TaskFilter, number> {
  return {
    all: tasks.length,
    today: tasks.filter((task) => matchesTaskFilter(task, 'today', today)).length,
    upcoming: tasks.filter((task) => matchesTaskFilter(task, 'upcoming', today)).length,
    completed: tasks.filter((task) => matchesTaskFilter(task, 'completed', today)).length,
    overdue: tasks.filter((task) => matchesTaskFilter(task, 'overdue', today)).length,
  }
}

function compareDueDates(a: string | null, b: string | null): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a.localeCompare(b)
}

/**
 * Open tasks first, ordered by quadrant rank then due date (undated last).
 * Completed tasks follow, ordered by due date then title.
 */
export function sortTasks(tasks: Task[], today: string): Task[] {
  return [...tasks].sort((a, b) => {
    const aOpen = isTaskOpen(a)
    const bOpen = isTaskOpen(b)
    if (aOpen !== bOpen) return aOpen ? -1 : 1

    if (aOpen && bOpen) {
      const quadrantDelta =
        QUADRANT_ORDER.indexOf(getQuadrant(a, today)) -
        QUADRANT_ORDER.indexOf(getQuadrant(b, today))
      if (quadrantDelta !== 0) return quadrantDelta
    }

    const dueDelta = compareDueDates(a.dueDate, b.dueDate)
    if (dueDelta !== 0) return dueDelta
    return a.title.localeCompare(b.title)
  })
}

export function getQuadrantTasks(
  tasks: Task[],
  quadrant: Quadrant,
  today: string,
): Task[] {
  return sortTasks(
    tasks.filter((task) => isTaskOpen(task) && getQuadrant(task, today) === quadrant),
    today,
  )
}

/** The due date for the next occurrence of a recurring task. */
export function nextTaskDueDate(task: Task): string {
  return nextRecurringDate(task.dueDate, task.repeatRule)
}

/** True when a recurring task has already spawned its next occurrence. */
export function hasSpawnedSuccessor(tasks: Task[], sourceId: string): boolean {
  return tasks.some((task) => task.repeatsFrom === sourceId)
}

/**
 * Build the next occurrence of a recurring task, or null when the task does
 * not repeat. The successor keeps the task's fields but starts open, planned
 * for no specific day, and due at the next recurrence date.
 */
export function buildRecurringSuccessor(
  task: Task,
  newId: string,
  now: string,
): Task | null {
  if (task.repeatRule === 'none') return null
  return {
    ...task,
    id: newId,
    repeatsFrom: task.id,
    dueDate: nextTaskDueDate(task),
    plannedFor: null,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  }
}

export function searchTasks(tasks: Task[], query: string, projects: Project[]): Task[] {
  const normalised = query.trim().toLowerCase()
  if (!normalised) return tasks
  const projectNames = new Map(projects.map((project) => [project.id, project.name]))
  return tasks.filter((task) => {
    const projectName = task.projectId ? (projectNames.get(task.projectId) ?? '') : ''
    return `${task.title} ${task.details} ${projectName}`.toLowerCase().includes(normalised)
  })
}

/**
 * The calendar day a future-planned task should appear under in the agenda:
 * its planned day when that day is today or later, otherwise its future deadline.
 */
export function getAgendaDate(task: Task, today: string): string | null {
  if (task.plannedFor !== null && task.plannedFor >= today) return task.plannedFor
  if (task.dueDate !== null && task.dueDate > today) return task.dueDate
  return null
}

export interface UpcomingGroup {
  date: string
  tasks: Task[]
}

/** Upcoming open tasks grouped by agenda day for the next `days` days. */
export function getUpcomingGroups(tasks: Task[], today: string, days = 7): UpcomingGroup[] {
  const end = addLocalDays(today, days)
  const groups = new Map<string, Task[]>()
  for (const task of tasks) {
    if (!isUpcomingTask(task, today)) continue
    const date = getAgendaDate(task, today)
    if (date === null || date > end) continue
    const group = groups.get(date)
    if (group) group.push(task)
    else groups.set(date, [task])
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, groupTasks]) => ({ date, tasks: sortTasks(groupTasks, today) }))
}

export function normaliseRepeatRule(value: string | undefined): RepeatRule {
  if (value === 'weekly' || value === 'monthly' || value === 'none') return value
  return 'none'
}
