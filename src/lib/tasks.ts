import {
  PRIORITY_ORDER,
  type StatusFilter,
  type Task,
  type TaskFields,
} from '../types'
import { addDays, nextDueDate, todayISO } from './date'

export const MAX_TAGS = 6
const MAX_TAG_LENGTH = 24
const PRIORITIES = new Set(['low', 'medium', 'high'])
const RECURRENCES = new Set(['none', 'daily', 'weekly', 'monthly'])

export function normalizeTags(input: string | string[]): string[] {
  const raw = typeof input === 'string' ? input.split(',') : input
  const seen = new Set<string>()
  const tags: string[] = []

  for (const item of raw) {
    const tag = item
      .trim()
      .replace(/^#+/, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_TAG_LENGTH)
    if (!tag) continue
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    tags.push(tag)
    if (tags.length === MAX_TAGS) break
  }

  return tags
}

export function sanitizeFields(fields: TaskFields): TaskFields {
  const title = fields.title.replace(/\s+/g, ' ').trim()
  return {
    title,
    priority: fields.priority,
    dueDate: fields.dueDate,
    tags: normalizeTags(fields.tags),
    recurrence: fields.dueDate ? fields.recurrence : 'none',
    bio: fields.bio.replace(/\r\n/g, '\n').trim().slice(0, 4000),
  }
}

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function createTask(fields: TaskFields, now: Date = new Date()): Task {
  const clean = sanitizeFields(fields)
  const timestamp = now.toISOString()
  return {
    id: newId(),
    title: clean.title,
    completed: false,
    priority: clean.priority,
    dueDate: clean.dueDate,
    tags: clean.tags,
    recurrence: clean.recurrence,
    bio: clean.bio,
    comments: [],
    createdAt: timestamp,
    updatedAt: timestamp,
    completedAt: null,
  }
}

export function updateTask(
  task: Task,
  fields: TaskFields,
  now: Date = new Date(),
): Task {
  const clean = sanitizeFields(fields)
  return {
    ...task,
    title: clean.title || task.title,
    priority: clean.priority,
    dueDate: clean.dueDate,
    tags: clean.tags,
    recurrence: clean.recurrence,
    bio: clean.bio,
    updatedAt: now.toISOString(),
  }
}

export function appendComment(task: Task, body: string, now: Date = new Date()): Task | null {
  const text = body.trim()
  if (!text) return null
  const timestamp = now.toISOString()
  return {
    ...task,
    comments: [
      ...(task.comments ?? []),
      { id: newId(), body: text.slice(0, 2000), createdAt: timestamp },
    ],
    updatedAt: timestamp,
  }
}

/**
 * Completing a repeating task consumes one occurrence: the task rolls to its
 * next due date and stays open instead of duplicating.
 */
export function toggleTask(
  task: Task,
  today: string = todayISO(),
  now: Date = new Date(),
): { task: Task; rolledTo: string | null } {
  const timestamp = now.toISOString()

  if (!task.completed && task.recurrence !== 'none' && task.dueDate) {
    const rolledTo = nextDueDate(task.dueDate, task.recurrence, today)
    return {
      task: {
        ...task,
        dueDate: rolledTo,
        completed: false,
        completedAt: null,
        updatedAt: timestamp,
      },
      rolledTo,
    }
  }

  const completed = !task.completed
  return {
    task: {
      ...task,
      completed,
      completedAt: completed ? timestamp : null,
      updatedAt: timestamp,
    },
    rolledTo: null,
  }
}

export interface TaskQuery {
  status: StatusFilter
  query: string
  tags: string[]
}

export function filterTasks(tasks: Task[], { status, query, tags }: TaskQuery): Task[] {
  const needle = query.trim().toLowerCase()
  const wantedTags = tags.map((tag) => tag.toLowerCase())

  return tasks.filter((task) => {
    if (status === 'active' && task.completed) return false
    if (status === 'done' && !task.completed) return false
    if (
      wantedTags.length > 0 &&
      !wantedTags.every((wanted) =>
        task.tags.some((tag) => tag.toLowerCase() === wanted),
      )
    ) {
      return false
    }
    if (!needle) return true
    return (
      task.title.toLowerCase().includes(needle) ||
      task.tags.some((t) => t.toLowerCase().includes(needle))
    )
  })
}

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1

    if (a.completed) {
      const byCompletion = (b.completedAt ?? '').localeCompare(a.completedAt ?? '')
      return byCompletion || b.updatedAt.localeCompare(a.updatedAt)
    }

    const byPriority = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
    if (byPriority !== 0) return byPriority

    const byDue = (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31')
    if (byDue !== 0) return byDue

    return b.createdAt.localeCompare(a.createdAt)
  })
}

export type TaskGroupId =
  | 'overdue'
  | 'today'
  | 'tomorrow'
  | 'upcoming'
  | 'someday'
  | 'done'

export interface TaskGroup {
  id: TaskGroupId
  label: string
  tasks: Task[]
}

const GROUP_LABELS: Record<TaskGroupId, string> = {
  overdue: 'Overdue',
  today: 'Today',
  tomorrow: 'Tomorrow',
  upcoming: 'Upcoming',
  someday: 'No date',
  done: 'Completed',
}

const GROUP_ORDER: TaskGroupId[] = [
  'overdue',
  'today',
  'tomorrow',
  'upcoming',
  'someday',
  'done',
]

export function groupTasks(tasks: Task[], today: string = todayISO()): TaskGroup[] {
  const buckets = new Map<TaskGroupId, Task[]>()
  const tomorrow = addDays(today, 1)

  for (const task of tasks) {
    let group: TaskGroupId
    if (task.completed) {
      group = 'done'
    } else if (!task.dueDate) {
      group = 'someday'
    } else if (task.dueDate < today) {
      group = 'overdue'
    } else if (task.dueDate === today) {
      group = 'today'
    } else if (task.dueDate === tomorrow) {
      group = 'tomorrow'
    } else {
      group = 'upcoming'
    }

    const bucket = buckets.get(group)
    if (bucket) bucket.push(task)
    else buckets.set(group, [task])
  }

  return GROUP_ORDER.filter((id) => buckets.has(id)).map((id) => ({
    id,
    label: GROUP_LABELS[id],
    tasks: buckets.get(id) ?? [],
  }))
}

export interface TagCount {
  tag: string
  count: number
}

export function collectTagCounts(tasks: Task[]): TagCount[] {
  const seen = new Map<string, TagCount>()
  for (const task of tasks) {
    for (const tag of task.tags) {
      const key = tag.toLowerCase()
      const entry = seen.get(key)
      if (entry) entry.count += 1
      else seen.set(key, { tag, count: 1 })
    }
  }
  return [...seen.values()].sort((a, b) => a.tag.localeCompare(b.tag))
}

export function countCompleted(tasks: Task[]): number {
  return tasks.reduce((total, task) => total + (task.completed ? 1 : 0), 0)
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function isComment(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const comment = value as Record<string, unknown>
  return (
    typeof comment.id === 'string' &&
    typeof comment.body === 'string' &&
    typeof comment.createdAt === 'string'
  )
}

/** Guards against stale or hand-edited IndexedDB records. */
export function isTask(value: unknown): value is Task {
  if (!value || typeof value !== 'object') return false
  const task = value as Record<string, unknown>
  return (
    typeof task.id === 'string' &&
    typeof task.title === 'string' &&
    typeof task.completed === 'boolean' &&
    typeof task.priority === 'string' &&
    PRIORITIES.has(task.priority) &&
    typeof task.recurrence === 'string' &&
    RECURRENCES.has(task.recurrence) &&
    (task.dueDate === null ||
      (typeof task.dueDate === 'string' && ISO_DATE.test(task.dueDate))) &&
    Array.isArray(task.tags) &&
    task.tags.every((tag) => typeof tag === 'string') &&
    (task.bio === undefined || typeof task.bio === 'string') &&
    (task.comments === undefined ||
      (Array.isArray(task.comments) && task.comments.every(isComment))) &&
    typeof task.createdAt === 'string' &&
    typeof task.updatedAt === 'string' &&
    (task.completedAt === null || typeof task.completedAt === 'string')
  )
}
