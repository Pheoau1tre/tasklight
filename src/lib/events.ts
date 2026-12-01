import type { Priority, Task, TaskEvent, TaskEventType } from '../types'
import { todayISO } from './date'
import { newId } from './id'

const EVENT_TYPES = new Set<TaskEventType>([
  'created',
  'completed',
  'reopened',
  'deleted',
  'imported',
])
const PRIORITIES = new Set<Priority>(['low', 'medium', 'high'])

function validTimestamp(value: string): string | null {
  if (typeof value !== 'string') return null
  const time = Date.parse(value)
  if (Number.isNaN(time)) return null
  return new Date(time).toISOString()
}

/** Builds one history record from the task state at the moment of the change. */
export function makeEvent(
  type: TaskEventType,
  task: Task,
  at: string = new Date().toISOString(),
): TaskEvent {
  return {
    id: newId(),
    taskId: task.id,
    type,
    at: validTimestamp(at) ?? new Date().toISOString(),
    title: task.title,
    priority: task.priority,
    dueDate: task.dueDate,
    tags: [...task.tags],
  }
}

/**
 * Seeds history for tasks that have no events yet. This covers data created
 * before the event log existed, and tasks brought in by a backup without
 * history. Existing history is never rewritten.
 */
export function seedEvents(tasks: Task[], existing: TaskEvent[] = []): TaskEvent[] {
  const key = (taskId: string, type: TaskEventType) => `${taskId}:${type}`
  const seen = new Set(existing.map((event) => key(event.taskId, event.type)))
  const seeded: TaskEvent[] = []

  for (const task of tasks) {
    const createdAt = validTimestamp(task.createdAt)
    if (createdAt && !seen.has(key(task.id, 'created'))) {
      seeded.push(makeEvent('created', task, createdAt))
    }
    if (task.completed && task.completedAt) {
      const completedAt = validTimestamp(task.completedAt)
      if (completedAt && !seen.has(key(task.id, 'completed'))) {
        seeded.push(makeEvent('completed', task, completedAt))
      }
    }
  }

  return seeded
}

/** Local calendar day (`YYYY-MM-DD`) for an event timestamp. */
export function eventDate(at: string): string | null {
  const time = Date.parse(at)
  if (Number.isNaN(time)) return null
  return todayISO(new Date(time))
}

export function completedDates(events: TaskEvent[]): string[] {
  const dates: string[] = []
  for (const event of events) {
    if (event.type !== 'completed') continue
    const date = eventDate(event.at)
    if (date) dates.push(date)
  }
  return dates
}

export function isTaskEvent(value: unknown): value is TaskEvent {
  if (!value || typeof value !== 'object') return false
  const event = value as Record<string, unknown>
  return (
    typeof event.id === 'string' &&
    typeof event.taskId === 'string' &&
    typeof event.type === 'string' &&
    EVENT_TYPES.has(event.type as TaskEventType) &&
    typeof event.at === 'string' &&
    !Number.isNaN(Date.parse(event.at)) &&
    typeof event.title === 'string' &&
    typeof event.priority === 'string' &&
    PRIORITIES.has(event.priority as Priority) &&
    (event.dueDate === null ||
      (typeof event.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(event.dueDate))) &&
    Array.isArray(event.tags) &&
    event.tags.every((tag) => typeof tag === 'string')
  )
}
