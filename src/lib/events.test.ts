import { describe, expect, it } from 'vitest'
import { createTask } from './tasks'
import { eventDate, isTaskEvent, makeEvent, seedEvents } from './events'

const base = {
  title: 'Ship it',
  priority: 'high' as const,
  dueDate: '2026-12-02',
  tags: ['Work'],
  recurrence: 'none' as const,
  bio: '',
}

describe('makeEvent', () => {
  it('copies the task snapshot needed by analytics', () => {
    const task = createTask(base, new Date('2026-12-01T09:00:00Z'))
    const event = makeEvent('completed', task, '2026-12-01T10:30:00')
    expect(event).toMatchObject({
      taskId: task.id,
      type: 'completed',
      title: 'Ship it',
      priority: 'high',
      dueDate: '2026-12-02',
      tags: ['Work'],
    })
    expect(event.tags).not.toBe(task.tags)
  })

  it('falls back to now for an unparseable timestamp', () => {
    const task = createTask(base)
    const event = makeEvent('created', task, 'not-a-date')
    expect(Number.isNaN(Date.parse(event.at))).toBe(false)
  })
})

describe('seedEvents', () => {
  it('backfills a missing completion even when a created event exists', () => {
    const task = createTask(
      { ...base, title: 'Done task' },
      new Date('2026-11-20T10:00:00'),
    )
    const done = {
      ...task,
      completed: true,
      completedAt: '2026-11-21T10:00:00',
    }
    const created = makeEvent('created', done, done.createdAt)
    const seeded = seedEvents([done], [created])
    expect(seeded.map((item) => item.type)).toEqual(['completed'])
  })
})

describe('eventDate', () => {
  it('maps a local timestamp to a local calendar day', () => {
    expect(eventDate('2026-12-01T23:30:00')).toBe('2026-12-01')
    expect(eventDate('nope')).toBeNull()
  })
})

describe('isTaskEvent', () => {
  it('accepts valid records and rejects malformed ones', () => {
    const task = createTask(base)
    const event = makeEvent('completed', task)
    expect(isTaskEvent(event)).toBe(true)
    expect(isTaskEvent({ ...event, type: 'archived' })).toBe(false)
    expect(isTaskEvent({ ...event, at: 'yesterday' })).toBe(false)
    expect(isTaskEvent({ ...event, priority: 'urgent' })).toBe(false)
    expect(isTaskEvent({ ...event, tags: [1] })).toBe(false)
    expect(isTaskEvent(null)).toBe(false)
  })
})
