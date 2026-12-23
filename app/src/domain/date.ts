import type { RepeatRule } from './types'

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

function matchISODate(value: string): RegExpExecArray {
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) {
    throw new Error(`Invalid calendar date: ${value}`)
  }
  return match
}

export function isValidISODate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

/** Format a Date as a local calendar date without converting through UTC. */
export function toLocalISODate(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addLocalDays(value: string, days: number): string {
  const match = matchISODate(value)
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  date.setDate(date.getDate() + days)
  return toLocalISODate(date)
}

export function formatDueDate(value: string | null, today: string = toLocalISODate()): string {
  if (!value) return 'No date'
  if (value === today) return 'Today'
  if (value === addLocalDays(today, 1)) return 'Tomorrow'
  if (value === addLocalDays(today, -1)) return 'Yesterday'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
    .format(new Date(`${value}T12:00:00`))
}

export function isDateBefore(a: string, b: string): boolean {
  return a < b
}

/**
 * Next due date for a recurring task. Weekly adds 7 days; monthly advances one
 * calendar month and clamps to the last day of the target month (Jan 31 → Feb 28/29).
 */
export function nextRecurringDate(value: string | null, rule: RepeatRule): string {
  const base = value ?? toLocalISODate()
  if (rule === 'weekly') return addLocalDays(base, 7)
  if (rule === 'monthly') {
    const match = matchISODate(base)
    const year = Number(match[1])
    const monthIndex = Number(match[2]) - 1
    const day = Number(match[3])
    const nextMonth = new Date(year, monthIndex + 1, 1)
    const lastDay = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate()
    nextMonth.setDate(Math.min(day, lastDay))
    return toLocalISODate(nextMonth)
  }
  return base
}

/** Local calendar date of an ISO timestamp (used for "completed today" checks). */
export function localDateOfTimestamp(timestamp: string): string {
  return toLocalISODate(new Date(timestamp))
}

export function formatLongDate(value: string): string {
  return new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date(`${value}T12:00:00`))
}

export function formatShortDate(value: string): string {
  return new Intl.DateTimeFormat('en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${value}T12:00:00`))
}
