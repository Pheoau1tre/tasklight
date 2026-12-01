import { useCallback, useState } from 'react'

const STORAGE_KEY = 'tasklight.weekly-goal'
export const DEFAULT_WEEKLY_GOAL = 10
export const MIN_WEEKLY_GOAL = 1
export const MAX_WEEKLY_GOAL = 50

export function clampGoal(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_WEEKLY_GOAL
  return Math.min(MAX_WEEKLY_GOAL, Math.max(MIN_WEEKLY_GOAL, Math.round(value)))
}

function readGoal(): number {
  if (typeof localStorage === 'undefined') return DEFAULT_WEEKLY_GOAL
  try {
    const stored = Number(localStorage.getItem(STORAGE_KEY))
    return Number.isFinite(stored) && stored > 0 ? clampGoal(stored) : DEFAULT_WEEKLY_GOAL
  } catch {
    return DEFAULT_WEEKLY_GOAL
  }
}

/** Weekly goal is a preference, not task data, so it stays out of IndexedDB. */
export function useWeeklyGoal(): [number, (next: number) => void] {
  const [goal, setGoalState] = useState(readGoal)

  const setGoal = useCallback((next: number) => {
    const clamped = clampGoal(next)
    setGoalState(clamped)
    try {
      localStorage.setItem(STORAGE_KEY, String(clamped))
    } catch {
      // A blocked preference store must never break the task list.
    }
  }, [])

  return [goal, setGoal]
}
