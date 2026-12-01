import type { Priority, Task, TaskEvent } from '../types'
import { PRIORITY_LABEL } from '../types'
import { addDays, parseISODate, todayISO } from './date'
import { completedDates, eventDate, seedEvents } from './events'

export interface DayActivity {
  date: string
  completed: number
  created: number
}

export interface StreakInfo {
  current: number
  best: number
  todayDone: number
}

export interface GoalProgress {
  completed: number
  goal: number
  remaining: number
  percent: number
  weekStart: string
}

export interface PrioritySlice {
  priority: Priority
  label: string
  open: number
  done: number
  total: number
}

export interface TagSlice {
  tag: string
  open: number
  done: number
  total: number
}

export interface OnTimeInfo {
  onTime: number
  late: number
  total: number
  rate: number
}

export interface Achievement {
  id: string
  title: string
  description: string
  progress: number
  target: number
  unlocked: boolean
}

export interface AnalyticsOptions {
  /** Hide history before this local day. `null` or omitted keeps everything. */
  startDate?: string | null
  /** Local days treated as rest: they keep a streak alive without adding to it. */
  restDays?: string[]
}

export interface Analytics {
  total: number
  open: number
  done: number
  overdue: number
  dueToday: number
  dueNext7: number
  completionRate: number
  todayCompleted: number
  streak: StreakInfo
  momentum: number
  weekly: GoalProgress
  series: DayActivity[]
  heatmap: DayActivity[]
  priorities: PrioritySlice[]
  tags: TagSlice[]
  onTime: OnTimeInfo
  weekdays: Array<{ label: string; count: number }>
  upcoming: Array<{ date: string; count: number }>
  achievements: Achievement[]
  focus: Task[]
}

const PRIORITY_LIST: Priority[] = ['high', 'medium', 'low']
const MONDAY_FIRST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SERIES_DAYS = 14
const HEATMAP_DAYS = 35
const RHYTHM_DAYS = 28

/**
 * A completion only counts until the same task is reopened. Recurring tasks
 * never reopen, so each completed occurrence stays counted.
 */
export function reconciledCompletions(events: TaskEvent[]): TaskEvent[] {
  const pending = new Map<string, TaskEvent>()
  for (const event of [...events].sort((a, b) => a.at.localeCompare(b.at))) {
    if (event.type === 'completed') {
      pending.set(event.id, event)
    } else if (event.type === 'reopened') {
      for (const [key, completion] of pending) {
        if (completion.taskId === event.taskId) pending.delete(key)
      }
    }
  }
  return [...pending.values()]
}

export function startOfWeek(iso: string): string {
  const date = parseISODate(iso)
  const offset = (date.getDay() + 6) % 7
  return addDays(iso, -offset)
}

function countByDate(events: TaskEvent[], type: TaskEvent['type']): Map<string, number> {
  const counts = new Map<string, number>()
  for (const event of events) {
    if (event.type !== type) continue
    const date = eventDate(event.at)
    if (!date) continue
    counts.set(date, (counts.get(date) ?? 0) + 1)
  }
  return counts
}

function currentStreak(
  dates: Set<string>,
  today: string,
  restDays: Set<string>,
): number {
  let cursor = dates.has(today) || restDays.has(today) ? today : addDays(today, -1)
  let streak = 0
  while (dates.has(cursor) || restDays.has(cursor)) {
    if (dates.has(cursor)) streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

function bestStreak(dates: Set<string>, restDays: Set<string>): number {
  const active = new Set([...dates, ...restDays])
  const starts = [...active].filter((date) => !active.has(addDays(date, -1)))
  let best = 0
  for (const start of starts) {
    let run = 0
    let cursor = start
    while (active.has(cursor)) {
      if (dates.has(cursor)) run += 1
      cursor = addDays(cursor, 1)
    }
    if (run > best) best = run
  }
  return best
}

function buildWeek(history: TaskEvent[], today: string, goal: number): GoalProgress {
  const weekStart = startOfWeek(today)
  let completed = 0
  for (const event of history) {
    if (event.type !== 'completed') continue
    const date = eventDate(event.at)
    if (date && date >= weekStart && date <= today) completed += 1
  }
  const safeGoal = Math.max(1, Math.round(goal))
  return {
    completed,
    goal: safeGoal,
    remaining: Math.max(0, safeGoal - completed),
    percent: Math.min(100, Math.round((completed / safeGoal) * 100)),
    weekStart,
  }
}

function buildSeries(history: TaskEvent[], today: string, days: number): DayActivity[] {
  const completed = countByDate(history, 'completed')
  const created = countByDate(history, 'created')
  return Array.from({ length: days }, (_, index) => {
    const date = addDays(today, index - (days - 1))
    return {
      date,
      completed: completed.get(date) ?? 0,
      created: created.get(date) ?? 0,
    }
  })
}

function buildTags(tasks: Task[]): TagSlice[] {
  const map = new Map<string, TagSlice>()
  for (const task of tasks) {
    for (const tag of task.tags) {
      const key = tag.toLowerCase()
      const entry = map.get(key)
      if (entry) {
        entry.total += 1
        if (task.completed) entry.done += 1
        else entry.open += 1
      } else {
        map.set(key, {
          tag,
          open: task.completed ? 0 : 1,
          done: task.completed ? 1 : 0,
          total: 1,
        })
      }
    }
  }
  return [...map.values()]
    .sort((a, b) => b.total - a.total || a.tag.localeCompare(b.tag))
    .slice(0, 8)
}

function buildOnTime(history: TaskEvent[]): OnTimeInfo {
  let onTime = 0
  let late = 0
  for (const event of history) {
    if (event.type !== 'completed' || !event.dueDate) continue
    const date = eventDate(event.at)
    if (!date) continue
    if (date <= event.dueDate) onTime += 1
    else late += 1
  }
  const total = onTime + late
  return { onTime, late, total, rate: total === 0 ? 0 : onTime / total }
}

function buildRhythm(history: TaskEvent[], today: string): Array<{ label: string; count: number }> {
  const start = addDays(today, -(RHYTHM_DAYS - 1))
  const counts = new Map<number, number>()
  for (const event of history) {
    if (event.type !== 'completed') continue
    const date = eventDate(event.at)
    if (!date || date < start || date > today) continue
    const day = (parseISODate(date).getDay() + 6) % 7
    counts.set(day, (counts.get(day) ?? 0) + 1)
  }
  return MONDAY_FIRST.map((label, index) => ({ label, count: counts.get(index) ?? 0 }))
}

function buildUpcoming(tasks: Task[], today: string): Array<{ date: string; count: number }> {
  const counts = new Map<string, number>()
  for (const task of tasks) {
    if (task.completed || !task.dueDate) continue
    counts.set(task.dueDate, (counts.get(task.dueDate) ?? 0) + 1)
  }
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(today, index)
    return { date, count: counts.get(date) ?? 0 }
  })
}

function buildAchievements(
  tasks: Task[],
  completedTotal: number,
  streak: StreakInfo,
  weekly: GoalProgress,
  open: number,
  tagCount: number,
  datedOpen: number,
): Achievement[] {
  const base: Array<Omit<Achievement, 'unlocked'>> = [
    {
      id: 'first',
      title: 'First light',
      description: 'Complete your first task.',
      progress: Math.min(1, completedTotal),
      target: 1,
    },
    {
      id: 'ten',
      title: 'Warming up',
      description: 'Log 10 completions, including recurring ones.',
      progress: completedTotal,
      target: 10,
    },
    {
      id: 'fifty',
      title: 'In stride',
      description: 'Log 50 completions, including recurring ones.',
      progress: completedTotal,
      target: 50,
    },
    {
      id: 'streak3',
      title: 'Three in a row',
      description: 'Reach a 3-day completion streak.',
      progress: Math.min(streak.best, 3),
      target: 3,
    },
    {
      id: 'streak7',
      title: 'Full week',
      description: 'Reach a 7-day completion streak.',
      progress: Math.min(streak.best, 7),
      target: 7,
    },
    {
      id: 'goal',
      title: 'Goal keeper',
      description: 'Hit your weekly completion goal.',
      progress: Math.min(weekly.completed, weekly.goal),
      target: weekly.goal,
    },
    {
      id: 'inbox',
      title: 'Clear slate',
      description: 'Have zero open tasks.',
      progress: open === 0 && tasks.length > 0 ? 1 : 0,
      target: 1,
    },
    {
      id: 'planner',
      title: 'Planner',
      description: 'Keep 5 open tasks with a due date.',
      progress: Math.min(datedOpen, 5),
      target: 5,
    },
    {
      id: 'curator',
      title: 'Curator',
      description: 'Use 5 different tags.',
      progress: Math.min(tagCount, 5),
      target: 5,
    },
  ]

  return base.map((item) => ({ ...item, unlocked: item.progress >= item.target }))
}

function pickFocus(tasks: Task[], today: string): Task[] {
  const open = tasks.filter((task) => !task.completed)
  const order: Record<Priority, number> = { high: 0, medium: 1, low: 2 }
  return [...open]
    .sort((a, b) => {
      const aDue = a.dueDate ?? '9999-12-31'
      const bDue = b.dueDate ?? '9999-12-31'
      const aUrgent = aDue <= today ? 0 : 1
      const bUrgent = bDue <= today ? 0 : 1
      if (aUrgent !== bUrgent) return aUrgent - bUrgent
      const byPriority = order[a.priority] - order[b.priority]
      if (byPriority !== 0) return byPriority
      return aDue.localeCompare(bDue)
    })
    .slice(0, 3)
}

/**
 * Pure analytics over current tasks and the local event log. No network, no
 * hidden state: the same tasks, events, day and goal always give the same
 * numbers.
 */
export function summarize(
  tasks: Task[],
  events: TaskEvent[],
  today: string = todayISO(),
  weeklyGoal = 10,
  options: AnalyticsOptions = {},
): Analytics {
  const startDate = options.startDate ?? null
  const restDays = new Set(options.restDays ?? [])
  const allMerged = [...events, ...seedEvents(tasks, events)]
  const fullOrdered = [...allMerged].sort((a, b) => a.at.localeCompare(b.at))
  const fullHistory = [
    ...fullOrdered.filter((event) => event.type !== 'completed'),
    ...reconciledCompletions(fullOrdered),
  ]
  const fullDates = new Set(completedDates(fullHistory))

  const merged = allMerged.filter((event) => {
    if (!startDate) return true
    const date = eventDate(event.at)
    return date !== null && date >= startDate
  })
  const ordered = [...merged].sort((a, b) => a.at.localeCompare(b.at))
  const history = [
    ...ordered.filter((event) => event.type !== 'completed'),
    ...reconciledCompletions(ordered),
  ]
  const dates = new Set(completedDates(history))
  const done = tasks.filter((task) => task.completed).length
  const open = tasks.length - done
  const overdue = tasks.filter(
    (task) => !task.completed && task.dueDate !== null && task.dueDate < today,
  ).length
  const dueToday = tasks.filter(
    (task) => !task.completed && task.dueDate === today,
  ).length
  const dueNext7 = tasks.filter(
    (task) =>
      !task.completed &&
      task.dueDate !== null &&
      task.dueDate >= today &&
      task.dueDate <= addDays(today, 6),
  ).length

  const streak: StreakInfo = {
    current: currentStreak(dates, today, restDays),
    // Best streak and the weekly goal are durable: a fresh window should not
    // take away progress the user already earned.
    best: bestStreak(fullDates, restDays),
    todayDone: countByDate(history, 'completed').get(today) ?? 0,
  }
  const weekly = buildWeek(fullHistory, today, weeklyGoal)
  const onTime = buildOnTime(history)

  const goalScore = Math.min(1, weekly.completed / weekly.goal) * 40
  const streakScore = Math.min(1, streak.current / 7) * 25
  const onTimeScore = onTime.total > 0 ? onTime.rate * 20 : 12
  const overdueScore = overdue === 0 ? 15 : Math.max(0, 15 - overdue * 2)
  const momentum = Math.round(goalScore + streakScore + onTimeScore + overdueScore)

  const completedTotal = fullHistory.filter((event) => event.type === 'completed').length
  const tagCount = new Set(tasks.flatMap((task) => task.tags.map((tag) => tag.toLowerCase())))
    .size
  const datedOpen = tasks.filter((task) => !task.completed && task.dueDate).length

  const priorities = PRIORITY_LIST.map((priority) => {
    const matching = tasks.filter((task) => task.priority === priority)
    const completed = matching.filter((task) => task.completed).length
    return {
      priority,
      label: PRIORITY_LABEL[priority],
      open: matching.length - completed,
      done: completed,
      total: matching.length,
    }
  })

  return {
    total: tasks.length,
    open,
    done,
    overdue,
    dueToday,
    dueNext7,
    completionRate: tasks.length === 0 ? 0 : done / tasks.length,
    todayCompleted: streak.todayDone,
    streak,
    momentum,
    weekly,
    series: buildSeries(history, today, SERIES_DAYS),
    heatmap: buildSeries(history, today, HEATMAP_DAYS),
    priorities,
    tags: buildTags(tasks),
    onTime,
    weekdays: buildRhythm(history, today),
    upcoming: buildUpcoming(tasks, today),
    achievements: buildAchievements(
      tasks,
      completedTotal,
      streak,
      weekly,
      open,
      tagCount,
      datedOpen,
    ),
    focus: pickFocus(tasks, today),
  }
}
