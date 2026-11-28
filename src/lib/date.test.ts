import { describe, expect, it } from 'vitest'
import {
  addMonths,
  formatDue,
  formatMonth,
  monthGrid,
  monthOf,
  nextDueDate,
  shiftMonth,
  todayISO,
} from './date'

describe('nextDueDate', () => {
  it('advances a daily task to tomorrow when due today', () => {
    expect(nextDueDate('2026-11-28', 'daily', '2026-11-28')).toBe('2026-11-29')
  })

  it('catches up an overdue weekly task past today', () => {
    expect(nextDueDate('2026-11-01', 'weekly', '2026-11-28')).toBe('2026-11-29')
  })

  it('keeps a monthly schedule anchored without day drift', () => {
    expect(nextDueDate('2026-01-31', 'monthly', '2026-02-01')).toBe('2026-02-28')
    expect(nextDueDate('2026-01-31', 'monthly', '2026-03-01')).toBe('2026-03-31')
  })

  it('leaves a non-repeating task untouched', () => {
    expect(nextDueDate('2026-11-01', 'none', '2026-11-28')).toBe('2026-11-01')
  })
})

describe('addMonths', () => {
  it('clamps to the last day of shorter months', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
  })
})

describe('formatDue', () => {
  const today = '2026-11-28'

  it('uses friendly relative labels', () => {
    expect(formatDue(today, today)).toBe('Today')
    expect(formatDue('2026-11-29', today)).toBe('Tomorrow')
    expect(formatDue('2026-11-27', today)).toBe('Yesterday')
  })

  it('includes the year only when it differs', () => {
    expect(formatDue('2027-01-04', today)).toBe('Mon 4 Jan 2027')
  })
})

describe('todayISO', () => {
  it('formats the local calendar date', () => {
    expect(todayISO(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('month helpers', () => {
  it('builds six Sunday-first weeks covering the month', () => {
    const grid = monthGrid('2026-09')
    expect(grid).toHaveLength(42)
    expect(grid[0]).toBe('2026-08-30')
    expect(grid[41]).toBe('2026-10-10')
    expect(grid).toContain('2026-09-01')
    expect(grid).toContain('2026-09-30')
  })

  it('shifts across year boundaries and formats labels', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(formatMonth('2026-11')).toBe('November 2026')
    expect(monthOf('2026-11-28')).toBe('2026-11')
  })
})
