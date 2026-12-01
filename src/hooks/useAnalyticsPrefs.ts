import { useCallback, useState } from 'react'
import { parseISODate, todayISO } from '../lib/date'

const START_KEY = 'tasklight.analytics-start'
const REST_KEY = 'tasklight.analytics-rest-days'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const MAX_REST_DAYS = 120

function isRealISODate(value: string): boolean {
  return ISO_DATE.test(value) && todayISO(parseISODate(value)) === value
}

function isValidStart(value: string): boolean {
  return isRealISODate(value) && value <= todayISO()
}

function readStartDate(): string | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const stored = localStorage.getItem(START_KEY)
    return stored && isValidStart(stored) ? stored : null
  } catch {
    return null
  }
}

function readRestDays(): string[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(REST_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    const today = todayISO()
    return [
      ...new Set(
        parsed
          .filter((value): value is string => typeof value === 'string')
          .filter((value) => isRealISODate(value) && value <= today),
      ),
    ]
      .sort()
      .slice(-MAX_REST_DAYS)
  } catch {
    return []
  }
}

export interface AnalyticsPrefs {
  /** Only count events on or after this local day. `null` means all history. */
  startDate: string | null
  restDays: string[]
  setStartDate: (next: string | null) => void
  toggleRestDay: (date: string) => void
  clearRestDays: () => void
}

/**
 * Analytics preferences are reversible and never delete task history. Starting
 * fresh only moves the window the dashboard looks through.
 */
export function useAnalyticsPrefs(): AnalyticsPrefs {
  const [startDate, setStartDateState] = useState(readStartDate)
  const [restDays, setRestDaysState] = useState(readRestDays)

  const setStartDate = useCallback((next: string | null) => {
    if (next !== null && !isValidStart(next)) return
    setStartDateState(next)
    try {
      if (next === null) localStorage.removeItem(START_KEY)
      else localStorage.setItem(START_KEY, next)
    } catch {
      // A blocked preference store must never break the dashboard.
    }
  }, [])

  const toggleRestDay = useCallback(
    (date: string) => {
      if (!isRealISODate(date) || date > todayISO()) return
      const next = restDays.includes(date)
        ? restDays.filter((day) => day !== date)
        : [...restDays, date].sort().slice(-MAX_REST_DAYS)
      setRestDaysState(next)
      try {
        localStorage.setItem(REST_KEY, JSON.stringify(next))
      } catch {
        // A blocked preference store must never break the dashboard.
      }
    },
    [restDays],
  )

  const clearRestDays = useCallback(() => {
    setRestDaysState([])
    try {
      localStorage.removeItem(REST_KEY)
    } catch {
      // A blocked preference store must never break the dashboard.
    }
  }, [])

  return { startDate, restDays, setStartDate, toggleRestDay, clearRestDays }
}
