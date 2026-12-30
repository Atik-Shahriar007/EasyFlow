import { describe, expect, it } from 'vitest'
import {
  formatDuration,
  getCompletedTasksThisWeek,
  getFocusSecondsForDate,
  getFocusSecondsForTask,
  getFocusSecondsForWeek,
  getTodayFocusSeconds,
  getWeeklyStats,
  startOfWeek,
} from './stats'
import type { FocusSession, Task } from './types'

const STAMP = '2026-12-20T09:00:00.000Z'

function makeSession(overrides: Partial<FocusSession> = {}): FocusSession {
  return {
    id: 'session-1',
    taskId: null,
    startedAt: '2026-12-23T09:00:00',
    endedAt: '2026-12-23T09:25:00',
    durationSeconds: 1500,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...overrides,
  }
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    projectId: null,
    title: 'Task',
    details: '',
    dueDate: null,
    plannedFor: null,
    isImportant: false,
    urgencyOverride: null,
    estimateMinutes: null,
    repeatRule: 'none',
    repeatsFrom: null,
    completedAt: null,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...overrides,
  }
}

describe('weekly boundaries', () => {
  it('starts weeks on Monday', () => {
    // 2026-12-23 is a Wednesday.
    expect(startOfWeek('2026-12-23')).toBe('2026-12-21')
    expect(startOfWeek('2026-12-21')).toBe('2026-12-21')
    // 2026-12-27 is a Sunday.
    expect(startOfWeek('2026-12-27')).toBe('2026-12-21')
    // Crossing a year boundary.
    expect(startOfWeek('2027-01-01')).toBe('2026-12-28')
  })
})

describe('focus time aggregation', () => {
  it('aggregates today and week focus seconds by local end date', () => {
    const sessions = [
      makeSession({ id: 'a', durationSeconds: 1500, endedAt: '2026-12-23T09:25:00' }),
      makeSession({ id: 'b', durationSeconds: 600, endedAt: '2026-12-24T10:00:00' }),
      makeSession({ id: 'c', durationSeconds: 300, endedAt: '2026-12-20T10:00:00' }), // previous week
      makeSession({ id: 'd', durationSeconds: 900, endedAt: '2026-12-27T18:00:00' }), // same week Sunday
    ]
    expect(getFocusSecondsForDate(sessions, '2026-12-23')).toBe(1500)
    expect(getTodayFocusSeconds(sessions, '2026-12-23')).toBe(1500)
    expect(getFocusSecondsForWeek(sessions, '2026-12-23')).toBe(1500 + 600 + 900)
  })

  it('aggregates focus time per task and ignores unlinked sessions', () => {
    const sessions = [
      makeSession({ id: 'a', taskId: 'task-1', durationSeconds: 600 }),
      makeSession({ id: 'b', taskId: null, durationSeconds: 1200 }),
      makeSession({ id: 'c', taskId: 'task-2', durationSeconds: 300 }),
    ]
    expect(getFocusSecondsForTask(sessions, 'task-1')).toBe(600)
    expect(getFocusSecondsForTask(sessions, 'missing')).toBe(0)
  })
})

describe('weekly task stats and duration formatting', () => {
  it('counts tasks completed during the current Monday-Sunday week', () => {
    const tasks = [
      makeTask({ id: 'a', completedAt: '2026-12-21T10:00:00' }), // Monday
      makeTask({ id: 'b', completedAt: '2026-12-27T20:00:00' }), // Sunday
      makeTask({ id: 'c', completedAt: '2026-12-20T10:00:00' }), // previous Sunday
      makeTask({ id: 'd', completedAt: null }),
    ]
    expect(getCompletedTasksThisWeek(tasks, '2026-12-23')).toBe(2)
    expect(getWeeklyStats(tasks, [], '2026-12-23')).toEqual({
      completedTasks: 2,
      focusSeconds: 0,
    })
  })

  it('formats durations compactly', () => {
    expect(formatDuration(0)).toBe('0s')
    expect(formatDuration(45)).toBe('45s')
    expect(formatDuration(60)).toBe('1 min')
    expect(formatDuration(1500)).toBe('25 min')
    expect(formatDuration(3600)).toBe('1h')
    expect(formatDuration(5400)).toBe('1h 30m')
  })
})
