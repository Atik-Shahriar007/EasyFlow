import { describe, expect, it } from 'vitest'
import type { Task } from './types'
import {
  buildRecurringSuccessor,
  filterTasks,
  getAgendaDate,
  getQuadrant,
  getQuadrantTasks,
  getUpcomingGroups,
  getTaskCounts,
  isInTodayList,
  isTaskOverdue,
  isTaskUrgent,
  isUpcomingTask,
  nextTaskDueDate,
  searchTasks,
  sortTasks,
} from './tasks'

const TODAY = '2026-12-23'
const STAMP = '2026-12-20T09:00:00.000Z'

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

describe('urgency and importance', () => {
  it('treats overdue, today, and tomorrow as urgent when automatic', () => {
    expect(isTaskUrgent(makeTask({ dueDate: '2026-12-22' }), TODAY)).toBe(true)
    expect(isTaskUrgent(makeTask({ dueDate: '2026-12-23' }), TODAY)).toBe(true)
    expect(isTaskUrgent(makeTask({ dueDate: '2026-12-24' }), TODAY)).toBe(true)
    expect(isTaskUrgent(makeTask({ dueDate: '2026-12-25' }), TODAY)).toBe(false)
  })

  it('treats tasks without a due date as not urgent', () => {
    expect(isTaskUrgent(makeTask(), TODAY)).toBe(false)
  })

  it('honours manual urgency overrides in both directions', () => {
    expect(isTaskUrgent(makeTask({ dueDate: '2026-12-22', urgencyOverride: false }), TODAY)).toBe(false)
    expect(isTaskUrgent(makeTask({ urgencyOverride: true }), TODAY)).toBe(true)
  })

  it('never treats completed tasks as urgent or overdue', () => {
    const completed = makeTask({
      dueDate: '2026-12-20',
      urgencyOverride: true,
      completedAt: '2026-12-21T10:00:00.000Z',
    })
    expect(isTaskUrgent(completed, TODAY)).toBe(false)
    expect(isTaskOverdue(completed, TODAY)).toBe(false)
  })

  it('does not use plannedFor for urgency', () => {
    expect(isTaskUrgent(makeTask({ plannedFor: TODAY }), TODAY)).toBe(false)
    expect(isTaskUrgent(makeTask({ plannedFor: '2026-12-21' }), TODAY)).toBe(false)
  })

  it('derives quadrants from both dimensions', () => {
    expect(getQuadrant(makeTask({ isImportant: true, urgencyOverride: true }), TODAY)).toBe('do-first')
    expect(getQuadrant(makeTask({ isImportant: true, urgencyOverride: false }), TODAY)).toBe('schedule')
    expect(getQuadrant(makeTask({ isImportant: false, urgencyOverride: true }), TODAY)).toBe('quick-wins')
    expect(getQuadrant(makeTask({ isImportant: false, urgencyOverride: false }), TODAY)).toBe('later')
  })
})

describe('today and upcoming views', () => {
  it('puts tasks planned for today and due today or earlier in Today', () => {
    expect(isInTodayList(makeTask({ plannedFor: TODAY, dueDate: '2027-01-10' }), TODAY)).toBe(true)
    expect(isInTodayList(makeTask({ dueDate: TODAY }), TODAY)).toBe(true)
    expect(isInTodayList(makeTask({ dueDate: '2026-12-20' }), TODAY)).toBe(true)
    expect(isInTodayList(makeTask({ dueDate: '2026-12-24' }), TODAY)).toBe(false)
    expect(isInTodayList(makeTask({ plannedFor: '2026-12-24' }), TODAY)).toBe(false)
    expect(isInTodayList(makeTask({ plannedFor: TODAY, completedAt: '2026-12-23T08:00:00' }), TODAY)).toBe(false)
  })

  it('puts future planned or due open tasks in Upcoming without duplicating Today', () => {
    expect(isUpcomingTask(makeTask({ plannedFor: '2026-12-24' }), TODAY)).toBe(true)
    expect(isUpcomingTask(makeTask({ dueDate: '2026-12-25' }), TODAY)).toBe(true)
    expect(isUpcomingTask(makeTask({ plannedFor: '2026-12-24', dueDate: '2026-12-25' }), TODAY)).toBe(true)
    expect(isUpcomingTask(makeTask({ plannedFor: TODAY }), TODAY)).toBe(false)
    expect(isUpcomingTask(makeTask({ dueDate: '2026-12-20' }), TODAY)).toBe(false)
    expect(isUpcomingTask(makeTask({ dueDate: '2026-12-24', completedAt: '2026-12-23T08:00:00' }), TODAY)).toBe(false)
  })

  it('includes tasks completed today in the Today filter', () => {
    const completedToday = makeTask({
      completedAt: '2026-12-23T08:00:00',
      dueDate: '2026-12-30',
    })
    expect(filterTasks([completedToday], 'today', TODAY)).toEqual([completedToday])
    const completedEarlier = makeTask({
      completedAt: '2026-12-22T08:00:00',
      dueDate: '2026-12-30',
    })
    expect(filterTasks([completedEarlier], 'today', TODAY)).toEqual([])
  })

  it('keeps filter counts consistent with the filter results', () => {
    const tasks = [
      makeTask({ id: 'a', dueDate: '2026-12-20' }),
      makeTask({ id: 'b', dueDate: TODAY }),
      makeTask({ id: 'c', dueDate: '2026-12-24' }),
      makeTask({ id: 'd', completedAt: '2026-12-23T08:00:00' }),
      makeTask({ id: 'e' }),
    ]
    const counts = getTaskCounts(tasks, TODAY)
    for (const filter of ['all', 'today', 'upcoming', 'completed', 'overdue'] as const) {
      expect(counts[filter]).toBe(filterTasks(tasks, filter, TODAY).length)
    }
    expect(counts).toEqual({
      all: 5,
      today: 3,
      upcoming: 1,
      completed: 1,
      overdue: 1,
    })
  })
})

describe('task ordering and grouping', () => {
  it('orders open tasks by quadrant then due date, with completed tasks last', () => {
    const doFirstLater = makeTask({ id: '1', title: 'A', isImportant: true, urgencyOverride: true, dueDate: '2026-12-25' })
    const doFirstSooner = makeTask({ id: '2', title: 'B', isImportant: true, urgencyOverride: true, dueDate: '2026-12-23' })
    const schedule = makeTask({ id: '3', title: 'C', isImportant: true, urgencyOverride: false })
    const laterUndated = makeTask({ id: '4', title: 'D', urgencyOverride: false })
    const completed = makeTask({ id: '5', title: 'E', completedAt: '2026-12-22T10:00:00.000Z' })

    const sorted = sortTasks(
      [completed, laterUndated, schedule, doFirstLater, doFirstSooner],
      TODAY,
    )
    expect(sorted.map((task) => task.id)).toEqual(['2', '1', '3', '4', '5'])
  })

  it('sorts undated open tasks after dated tasks within the same quadrant', () => {
    const undated = makeTask({ id: 'undated', isImportant: true, urgencyOverride: false })
    const dated = makeTask({ id: 'dated', isImportant: true, urgencyOverride: false, dueDate: '2027-01-05' })
    expect(sortTasks([undated, dated], TODAY).map((task) => task.id)).toEqual(['dated', 'undated'])
  })

  it('groups open tasks by quadrant for the priority board', () => {
    const urgentImportant = makeTask({ id: 'ui', isImportant: true, urgencyOverride: true })
    const schedule = makeTask({ id: 's', isImportant: true, urgencyOverride: false })
    const completed = makeTask({ id: 'done', isImportant: true, urgencyOverride: true, completedAt: '2026-12-23T08:00:00' })

    expect(getQuadrantTasks([urgentImportant, schedule, completed], 'do-first', TODAY).map((t) => t.id)).toEqual(['ui'])
    expect(getQuadrantTasks([urgentImportant, schedule, completed], 'schedule', TODAY).map((t) => t.id)).toEqual(['s'])
    expect(getQuadrantTasks([urgentImportant, schedule, completed], 'quick-wins', TODAY)).toEqual([])
  })

  it('computes the next due date for repeating tasks', () => {
    expect(nextTaskDueDate(makeTask({ dueDate: '2026-12-23', repeatRule: 'weekly' }))).toBe('2026-12-30')
    expect(nextTaskDueDate(makeTask({ dueDate: '2026-01-31', repeatRule: 'monthly' }))).toBe('2026-02-28')
  })

  it('builds a clean successor occurrence for recurring tasks', () => {
    const source = makeTask({
      id: 'source',
      title: 'Weekly review',
      dueDate: '2026-12-23',
      plannedFor: '2026-12-23',
      repeatRule: 'weekly',
      isImportant: true,
      details: 'Check notes',
    })
    const successor = buildRecurringSuccessor(source, 'next-1', '2026-12-24T08:00:00.000Z')
    expect(successor).toMatchObject({
      id: 'next-1',
      repeatsFrom: 'source',
      title: 'Weekly review',
      dueDate: '2026-12-30',
      plannedFor: null,
      completedAt: null,
      isImportant: true,
      repeatRule: 'weekly',
      createdAt: '2026-12-24T08:00:00.000Z',
    })
    expect(buildRecurringSuccessor(makeTask({ repeatRule: 'none' }), 'x', STAMP)).toBeNull()
  })
})

describe('task search and upcoming agenda', () => {
  it('searches titles, details, and project names case-insensitively', () => {
    const project = {
      id: 'p1',
      name: 'Semester 4',
      description: '',
      color: 'violet' as const,
      archivedAt: null,
      createdAt: STAMP,
      updatedAt: STAMP,
    }
    const tasks = [
      makeTask({ id: 'a', title: 'Read chapter', details: 'Operating systems' }),
      makeTask({ id: 'b', title: 'Essay', projectId: 'p1' }),
    ]
    expect(searchTasks(tasks, 'CHAPTER', [project]).map((task) => task.id)).toEqual(['a'])
    expect(searchTasks(tasks, 'systems', [project]).map((task) => task.id)).toEqual(['a'])
    expect(searchTasks(tasks, 'semester', [project]).map((task) => task.id)).toEqual(['b'])
    expect(searchTasks(tasks, '  ', [project]).map((task) => task.id)).toEqual(['a', 'b'])
  })

  it('groups upcoming tasks by planned day or future deadline within the window', () => {
    const tasks = [
      makeTask({ id: 'planned', plannedFor: '2026-12-24', dueDate: '2027-01-05' }),
      makeTask({ id: 'due-tomorrow', dueDate: '2026-12-24' }),
      makeTask({ id: 'due-later', dueDate: '2026-12-26' }),
      makeTask({ id: 'beyond-window', dueDate: '2027-01-10' }),
      makeTask({ id: 'today', dueDate: TODAY }),
      makeTask({ id: 'past-plan-future-due', plannedFor: '2026-12-20', dueDate: '2026-12-25' }),
    ]
    expect(getAgendaDate(tasks[0]!, TODAY)).toBe('2026-12-24')
    expect(getAgendaDate(tasks[1]!, TODAY)).toBe('2026-12-24')

    const groups = getUpcomingGroups(tasks, TODAY)
    expect(groups.map((group) => group.date)).toEqual([
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
    ])
    expect(groups[0]?.tasks.map((task) => task.id).sort()).toEqual(['due-tomorrow', 'planned'])
    expect(groups[1]?.tasks.map((task) => task.id)).toEqual(['past-plan-future-due'])
  })
})
