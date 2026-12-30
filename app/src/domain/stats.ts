import { addLocalDays, localDateOfTimestamp } from './date'
import type { FocusSession, Task } from './types'

/** ISO calendar date of the Monday that starts the week containing `today`. */
export function startOfWeek(today: string): string {
  const date = new Date(`${today}T12:00:00`)
  const offset = (date.getDay() + 6) % 7
  return addLocalDays(today, -offset)
}

function endOfWeek(today: string): string {
  return addLocalDays(startOfWeek(today), 6)
}

/** Focus time recorded for a single local calendar day (by session end date). */
export function getFocusSecondsForDate(sessions: FocusSession[], date: string): number {
  return sessions
    .filter((session) => localDateOfTimestamp(session.endedAt) === date)
    .reduce((total, session) => total + session.durationSeconds, 0)
}

export function getTodayFocusSeconds(sessions: FocusSession[], today: string): number {
  return getFocusSecondsForDate(sessions, today)
}

export function getFocusSecondsForWeek(sessions: FocusSession[], today: string): number {
  const start = startOfWeek(today)
  const end = endOfWeek(today)
  return sessions
    .filter((session) => {
      const day = localDateOfTimestamp(session.endedAt)
      return day >= start && day <= end
    })
    .reduce((total, session) => total + session.durationSeconds, 0)
}

export function getFocusSecondsForTask(sessions: FocusSession[], taskId: string): number {
  return sessions
    .filter((session) => session.taskId === taskId)
    .reduce((total, session) => total + session.durationSeconds, 0)
}

export function getCompletedTasksThisWeek(tasks: Task[], today: string): number {
  const start = startOfWeek(today)
  const end = endOfWeek(today)
  return tasks.filter((task) => {
    if (task.completedAt === null) return false
    const day = localDateOfTimestamp(task.completedAt)
    return day >= start && day <= end
  }).length
}

export interface WeeklyStats {
  completedTasks: number
  focusSeconds: number
}

export function getWeeklyStats(
  tasks: Task[],
  sessions: FocusSession[],
  today: string,
): WeeklyStats {
  return {
    completedTasks: getCompletedTasksThisWeek(tasks, today),
    focusSeconds: getFocusSecondsForWeek(sessions, today),
  }
}

/** Human-friendly focus duration, e.g. "0s", "45s", "25 min", "1h 15m". */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  return remainder === 0 ? `${hours}h` : `${hours}h ${remainder}m`
}
