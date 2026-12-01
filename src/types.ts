export type Priority = 'low' | 'medium' | 'high'

export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly'

export type StatusFilter = 'all' | 'active' | 'done'

export type ViewMode = 'list' | 'calendar' | 'analytics'

export interface TaskComment {
  id: string
  body: string
  createdAt: string
}

export interface Task {
  id: string
  title: string
  completed: boolean
  priority: Priority
  /** Local calendar date, `YYYY-MM-DD`. */
  dueDate: string | null
  tags: string[]
  recurrence: Recurrence
  bio: string
  comments: TaskComment[]
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export type TaskEventType = 'created' | 'completed' | 'reopened' | 'deleted' | 'imported'

/**
 * A small, append-only history record. Events stay useful after a task is
 * deleted, so analytics can be accurate without keeping deleted tasks around.
 */
export interface TaskEvent {
  id: string
  taskId: string
  type: TaskEventType
  /** ISO timestamp. */
  at: string
  title: string
  priority: Priority
  dueDate: string | null
  tags: string[]
}

/** The user-editable part of a task. */
export interface TaskFields {
  title: string
  priority: Priority
  dueDate: string | null
  tags: string[]
  recurrence: Recurrence
  bio: string
}

export const PRIORITY_ORDER: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

export const RECURRENCE_LABEL: Record<Recurrence, string> = {
  none: 'Never',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
}
