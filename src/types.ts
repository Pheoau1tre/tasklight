export type Priority = 'low' | 'medium' | 'high'

export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly'

export type StatusFilter = 'all' | 'active' | 'done'

export type ViewMode = 'list' | 'calendar'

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
  /** Plain-text notes; lines starting with `- ` render as bullets. */
  bio: string
  /** Key from the bundled task icon presets. */
  icon: string | null
  comments: TaskComment[]
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

/** The user-editable part of a task. */
export interface TaskFields {
  title: string
  priority: Priority
  dueDate: string | null
  tags: string[]
  recurrence: Recurrence
  bio: string
  icon: string | null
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
