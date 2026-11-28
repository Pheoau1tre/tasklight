import type { Recurrence } from '../types'

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayISO(now: Date = new Date()): string {
  return toISODate(now)
}

export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

/** Adds whole months, clamping to the last valid day (Jan 31 -> Feb 28). */
export function addMonths(iso: string, months: number): string {
  const [year, month, day] = iso.split('-').map(Number)
  const lastDay = new Date(year, month - 1 + months + 1, 0).getDate()
  return toISODate(new Date(year, month - 1 + months, Math.min(day, lastDay)))
}

export function isOverdue(iso: string, today: string = todayISO()): boolean {
  return iso < today
}

function advance(iso: string, recurrence: Exclude<Recurrence, 'none'>, step: number): string {
  switch (recurrence) {
    case 'daily':
      return addDays(iso, step)
    case 'weekly':
      return addDays(iso, step * 7)
    case 'monthly':
      return addMonths(iso, step)
  }
}

/**
 * First occurrence strictly after both the original due date and today.
 * Anchored to the original date so month lengths never drift the schedule.
 */
export function nextDueDate(
  fromISO: string,
  recurrence: Recurrence,
  today: string = todayISO(),
): string {
  if (recurrence === 'none') return fromISO

  const floor = today > fromISO ? today : fromISO
  let candidate = fromISO
  for (let step = 1; step <= 600; step += 1) {
    candidate = advance(fromISO, recurrence, step)
    if (candidate > floor) return candidate
  }
  return candidate
}

export function formatDue(iso: string, today: string = todayISO()): string {
  if (iso === today) return 'Today'
  if (iso === addDays(today, 1)) return 'Tomorrow'
  if (iso === addDays(today, -1)) return 'Yesterday'

  const date = parseISODate(iso)
  const sameYear = date.getFullYear() === Number(today.slice(0, 4))
  const label = `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`
  return sameYear ? label : `${label} ${date.getFullYear()}`
}

export function formatFullDate(iso: string): string {
  return new Intl.DateTimeFormat('en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(parseISODate(iso))
}

export function formatToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now)
}

export function monthOf(iso: string): string {
  return iso.slice(0, 7)
}

export function formatMonth(month: string): string {
  return new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
  }).format(parseISODate(`${month}-01`))
}

export function shiftMonth(month: string, delta: number): string {
  return addMonths(`${month}-01`, delta).slice(0, 7)
}

/** Six week rows starting on Sunday, covering the whole month. */
export function monthGrid(month: string): string[] {
  const first = `${month}-01`
  const start = addDays(first, -parseISODate(first).getDay())
  return Array.from({ length: 42 }, (_, index) => addDays(start, index))
}
