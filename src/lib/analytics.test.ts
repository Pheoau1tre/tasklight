import { describe, expect, it } from 'vitest'
import type { Task, TaskEvent } from '../types'
import { createTask } from './tasks'
import { seedEvents } from './events'
import { reconciledCompletions, startOfWeek, summarize } from './analytics'

const base = {
  title: 'Task',
  priority: 'medium' as const,
  dueDate: null,
  tags: [] as string[],
  recurrence: 'none' as const,
  bio: '',
}

function task(overrides: Partial<Task> = {}): Task {
  return {
    ...createTask(base, new Date('2026-11-20T10:00:00')),
    ...overrides,
  }
}

function event(
  type: TaskEvent['type'],
  at: string,
  overrides: Partial<TaskEvent> = {},
): TaskEvent {
  return {
    id: `${type}-${at}`,
    taskId: 'task-1',
    type,
    at,
    title: 'Task',
    priority: 'medium',
    dueDate: null,
    tags: [],
    ...overrides,
  }
}

describe('reconciledCompletions', () => {
  it('drops a completion that was reopened, and keeps the next one', () => {
    const first = event('completed', '2026-11-30T09:00:00')
    const reopen = event('reopened', '2026-11-30T10:00:00')
    const second = event('completed', '2026-11-30T11:00:00', { id: 'second' })
    expect(reconciledCompletions([first, reopen])).toEqual([])
    expect(reconciledCompletions([first, reopen, second])).toEqual([second])
  })
})

describe('startOfWeek', () => {
  it('anchors weeks to Monday', () => {
    expect(startOfWeek('2026-12-01')).toBe('2026-11-30')
    expect(startOfWeek('2026-11-29')).toBe('2026-11-23')
    expect(startOfWeek('2026-11-30')).toBe('2026-11-30')
  })
})

describe('summarize', () => {
  const today = '2026-12-01'
  const tasks = [
    task({ title: 'overdue', priority: 'high', dueDate: '2026-11-30' }),
    task({ title: 'today', priority: 'medium', dueDate: today }),
    task({ title: 'upcoming', priority: 'low', dueDate: '2026-12-05' }),
    task({
      title: 'done',
      priority: 'low',
      dueDate: '2026-11-28',
      completed: true,
      completedAt: '2026-11-28T12:00:00',
    }),
  ]
  const events = [
    ...seedEvents(tasks),
    event('created', '2026-11-20T10:00:00'),
    event('completed', '2026-11-20T11:00:00'),
    event('completed', '2026-11-29T11:00:00', { dueDate: '2026-11-30' }),
    event('completed', '2026-11-30T11:00:00', { dueDate: '2026-11-30' }),
    event('completed', '2026-12-01T11:00:00', { dueDate: '2026-11-29' }),
  ]

  const result = summarize(tasks, events, today, 5)

  it('counts totals and due buckets', () => {
    expect(result.total).toBe(4)
    expect(result.open).toBe(3)
    expect(result.done).toBe(1)
    expect(result.overdue).toBe(1)
    expect(result.dueToday).toBe(1)
    expect(result.dueNext7).toBe(2)
    expect(result.completionRate).toBe(0.25)
  })

  it('computes current and best streaks from local completion days', () => {
    expect(result.streak.current).toBe(4)
    expect(result.streak.best).toBe(4)
    expect(result.streak.todayDone).toBe(1)
  })

  it('tracks the weekly goal from Monday through today', () => {
    expect(result.weekly.weekStart).toBe('2026-11-30')
    expect(result.weekly.completed).toBe(2)
    expect(result.weekly.goal).toBe(5)
    expect(result.weekly.remaining).toBe(3)
    expect(result.weekly.percent).toBe(40)
  })

  it('computes on-time rate from completion events with due dates', () => {
    expect(result.onTime.onTime).toBe(3)
    expect(result.onTime.late).toBe(1)
    expect(result.onTime.rate).toBe(0.75)
  })

  it('builds a 14-day series ending today', () => {
    expect(result.series).toHaveLength(14)
    expect(result.series.at(-1)?.date).toBe(today)
    expect(result.series.at(-1)?.completed).toBe(1)
    expect(result.series.at(-1)?.created).toBe(0)
  })

  it('keeps momentum bounded and explains overdue work', () => {
    expect(result.momentum).toBeGreaterThan(0)
    expect(result.momentum).toBeLessThanOrEqual(100)
    expect(result.momentum).toBe(58)
  })

  it('groups priorities, tags, and upcoming load', () => {
    expect(result.priorities.map((item) => item.priority)).toEqual([
      'high',
      'medium',
      'low',
    ])
    expect(result.upcoming).toHaveLength(7)
    expect(result.upcoming.find((item) => item.date === '2026-12-05')?.count).toBe(1)
  })

  it('unlocks achievements from real progress', () => {
    const first = result.achievements.find((item) => item.id === 'first')
    const fifty = result.achievements.find((item) => item.id === 'fifty')
    expect(first?.unlocked).toBe(true)
    expect(fifty?.unlocked).toBe(false)
    expect(fifty?.progress).toBe(5)
  })

  it('returns a calm empty state without tasks', () => {
    const empty = summarize([], [], today, 10)
    expect(empty.total).toBe(0)
    expect(empty.completionRate).toBe(0)
    expect(empty.focus).toEqual([])
    expect(empty.achievements.every((item) => !item.unlocked)).toBe(true)
  })
})

describe('history window and rest days', () => {
  const today = '2026-12-01'

  it('hides history before the chosen start day', () => {
    const events = [
      event('completed', '2026-11-28T10:00:00'),
      event('completed', '2026-11-30T10:00:00'),
      event('completed', '2026-12-01T10:00:00'),
    ]
    const result = summarize([], events, today, 10, { startDate: '2026-11-30' })
    expect(result.streak.current).toBe(2)
    expect(result.weekly.completed).toBe(2)
    expect(result.series.find((day) => day.date === '2026-11-28')?.completed).toBe(0)
    expect(result.series.find((day) => day.date === '2026-11-30')?.completed).toBe(1)
  })

  it('keeps weekly progress and earned achievements after a fresh start', () => {
    const events = [
      event('completed', '2026-11-30T10:00:00'),
      event('completed', '2026-12-01T10:00:00'),
    ]
    const result = summarize([], events, today, 10, { startDate: today })
    expect(result.streak.current).toBe(1)
    expect(result.streak.best).toBe(2)
    expect(result.weekly.completed).toBe(2)
    expect(result.achievements.find((item) => item.id === 'first')?.unlocked).toBe(true)
    expect(result.series.find((day) => day.date === '2026-11-30')?.completed).toBe(0)
  })

  it('lets a rest day bridge a streak without counting a completion', () => {
    const events = [
      event('completed', '2026-11-29T10:00:00'),
      event('completed', '2026-12-01T10:00:00'),
    ]
    const plain = summarize([], events, today, 10)
    const rested = summarize([], events, today, 10, {
      restDays: ['2026-11-30'],
    })
    expect(plain.streak.current).toBe(1)
    expect(rested.streak.current).toBe(2)
    expect(rested.streak.best).toBe(2)
  })
})

describe('seedEvents', () => {
  it('backfills created and completed history once', () => {
    const done = task({
      completed: true,
      createdAt: '2026-11-20T10:00:00',
      completedAt: '2026-11-21T10:00:00',
    })
    const seeded = seedEvents([done])
    expect(seeded.map((item) => item.type)).toEqual(['created', 'completed'])
    expect(seeded[1]?.at).toBe(new Date('2026-11-21T10:00:00').toISOString())
    expect(seedEvents([done], seeded)).toEqual([])
  })
})
