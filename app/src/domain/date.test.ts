import { describe, expect, it } from 'vitest'
import {
  addLocalDays,
  formatDueDate,
  isValidISODate,
  localDateOfTimestamp,
  nextRecurringDate,
  toLocalISODate,
} from './date'

describe('local calendar date helpers', () => {
  it('formats a local Date without converting through UTC', () => {
    const date = new Date(2026, 11, 16, 23, 30)
    expect(toLocalISODate(date)).toBe('2026-12-16')
    expect(localDateOfTimestamp('2026-12-16T23:30:00')).toBe('2026-12-16')
  })

  it('adds days across month and year boundaries', () => {
    expect(addLocalDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addLocalDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addLocalDays('2028-02-28', 1)).toBe('2028-02-29')
  })

  it('validates ISO calendar dates, rejecting impossible days', () => {
    expect(isValidISODate('2026-12-23')).toBe(true)
    expect(isValidISODate('2028-02-29')).toBe(true)
    expect(isValidISODate('2026-02-29')).toBe(false)
    expect(isValidISODate('2026-02-30')).toBe(false)
    expect(isValidISODate('2026-13-01')).toBe(false)
    expect(isValidISODate('23-12-2026')).toBe(false)
    expect(isValidISODate('')).toBe(false)
  })

  it('formats relative due labels', () => {
    expect(formatDueDate('2026-12-23', '2026-12-23')).toBe('Today')
    expect(formatDueDate('2026-12-24', '2026-12-23')).toBe('Tomorrow')
    expect(formatDueDate('2026-12-22', '2026-12-23')).toBe('Yesterday')
    expect(formatDueDate(null, '2026-12-23')).toBe('No date')
    expect(formatDueDate('2026-12-28', '2026-12-23')).toBe('Dec 28')
  })

  it('advances weekly recurrence by seven days', () => {
    expect(nextRecurringDate('2026-12-23', 'weekly')).toBe('2026-12-30')
    expect(nextRecurringDate('2026-12-28', 'weekly')).toBe('2027-01-04')
  })

  it('advances monthly recurrence and clamps to month end', () => {
    expect(nextRecurringDate('2026-01-31', 'monthly')).toBe('2026-02-28')
    expect(nextRecurringDate('2028-01-31', 'monthly')).toBe('2028-02-29')
    expect(nextRecurringDate('2026-03-31', 'monthly')).toBe('2026-04-30')
    expect(nextRecurringDate('2026-12-15', 'monthly')).toBe('2027-01-15')
  })

  it('returns the base date for non-repeating tasks', () => {
    expect(nextRecurringDate('2026-12-23', 'none')).toBe('2026-12-23')
  })
})
