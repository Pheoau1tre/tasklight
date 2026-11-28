import { useCallback, useEffect, useRef, useState } from 'react'
import { formatDue } from '../lib/date'
import {
  deleteTask as deleteStoredTask,
  deleteTasks,
  loadTasks,
  replaceAllTasks as replaceAllStored,
  saveTask,
} from '../lib/db'
import { appendComment, createTask, sortTasks, toggleTask, updateTask } from '../lib/tasks'
import { RECURRENCE_LABEL, type Task, type TaskFields } from '../types'

export type LoadPhase = 'loading' | 'ready' | 'error'

export interface NoticeAction {
  label: string
  run: () => void
}

export interface Notice {
  id: number
  message: string
  action?: NoticeAction
}

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [phase, setPhase] = useState<LoadPhase>('loading')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [pendingWrites, setPendingWrites] = useState(0)
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null)
  const tasksRef = useRef<Task[]>([])
  const removedIds = useRef(new Set<string>())
  const noticeId = useRef(0)

  const commit = useCallback((next: Task[]) => {
    tasksRef.current = next
    setTasks(next)
  }, [])

  const notify = useCallback((message: string, action?: NoticeAction) => {
    noticeId.current += 1
    setNotice({ id: noticeId.current, message, action })
  }, [])

  const dismissNotice = useCallback(() => setNotice(null), [])

  /** A reload is authoritative: used for retry and write-failure recovery. */
  const reload = useCallback(async () => {
    const stored = await loadTasks()
    removedIds.current.clear()
    commit(sortTasks(stored))
    setPhase('ready')
  }, [commit])

  useEffect(() => {
    let cancelled = false
    loadTasks()
      .then((stored) => {
        if (cancelled) return
        // Keep optimistic work made before hydration finished; last write wins.
        const merged = new Map(stored.map((task) => [task.id, task]))
        for (const task of tasksRef.current) merged.set(task.id, task)
        for (const id of removedIds.current) merged.delete(id)
        removedIds.current.clear()
        commit(sortTasks([...merged.values()]))
        setLastSavedAt(Date.now())
        setPhase('ready')
      })
      .catch(() => {
        if (!cancelled) setPhase('error')
      })
    return () => {
      cancelled = true
    }
  }, [commit])

  /** Writes are optimistic; a failure re-reads IndexedDB so the UI cannot drift. */
  const persist = useCallback(
    async (work: () => Promise<void>) => {
      setPendingWrites((count) => count + 1)
      try {
        await work()
        setLastSavedAt(Date.now())
      } catch {
        notify('Could not save to this browser. Restoring stored tasks.')
        try {
          await reload()
        } catch {
          setPhase('error')
        }
      } finally {
        setPendingWrites((count) => count - 1)
      }
    },
    [notify, reload],
  )

  const addTask = useCallback(
    (fields: TaskFields) => {
      const created = createTask(fields)
      commit(sortTasks([created, ...tasksRef.current]))
      void persist(() => saveTask(created))
    },
    [commit, persist],
  )

  const editTask = useCallback(
    (id: string, fields: TaskFields) => {
      const current = tasksRef.current.find((task) => task.id === id)
      if (!current) return
      const updated = updateTask(current, fields)
      commit(sortTasks(tasksRef.current.map((task) => (task.id === id ? updated : task))))
      void persist(() => saveTask(updated))
    },
    [commit, persist],
  )

  const comment = useCallback(
    (id: string, body: string) => {
      const current = tasksRef.current.find((task) => task.id === id)
      if (!current) return
      const updated = appendComment(current, body)
      if (!updated) return
      commit(sortTasks(tasksRef.current.map((task) => (task.id === id ? updated : task))))
      void persist(() => saveTask(updated))
    },
    [commit, persist],
  )

  const toggle = useCallback(
    (id: string) => {
      const current = tasksRef.current.find((task) => task.id === id)
      if (!current) return
      const { task, rolledTo } = toggleTask(current)
      commit(sortTasks(tasksRef.current.map((item) => (item.id === id ? task : item))))
      void persist(() => saveTask(task))
      if (rolledTo) {
        notify(`${RECURRENCE_LABEL[current.recurrence]} task moved to ${formatDue(rolledTo)}.`)
      }
    },
    [commit, notify, persist],
  )

  const replaceAll = useCallback(
    (next: Task[]) => {
      const previous = tasksRef.current
      const sorted = sortTasks(next)
      commit(sorted)
      void persist(() => replaceAllStored(sorted))
      const noun = sorted.length === 1 ? 'task' : 'tasks'
      notify(`Imported ${sorted.length} ${noun}.`, {
        label: 'Undo',
        run: () => {
          commit(previous)
          void persist(() => replaceAllStored(previous))
        },
      })
    },
    [commit, notify, persist],
  )

  const removeTask = useCallback(
    (id: string) => {
      const target = tasksRef.current.find((task) => task.id === id)
      if (!target) return
      removedIds.current.add(id)
      commit(tasksRef.current.filter((task) => task.id !== id))
      void persist(() => deleteStoredTask(id))
      notify('Task deleted.', {
        label: 'Undo',
        run: () => {
          removedIds.current.delete(target.id)
          commit(sortTasks([target, ...tasksRef.current]))
          void persist(() => saveTask(target))
        },
      })
    },
    [commit, notify, persist],
  )

  const clearCompleted = useCallback(() => {
    const done = tasksRef.current.filter((task) => task.completed)
    if (done.length === 0) return
    for (const task of done) removedIds.current.add(task.id)
    commit(tasksRef.current.filter((task) => !task.completed))
    void persist(() => deleteTasks(done.map((task) => task.id)))
    const noun = done.length === 1 ? 'task' : 'tasks'
    notify(`${done.length} completed ${noun} cleared.`, {
      label: 'Undo',
      run: () => {
        const restored = new Map(tasksRef.current.map((task) => [task.id, task]))
        for (const task of done) {
          removedIds.current.delete(task.id)
          restored.set(task.id, task)
        }
        commit(sortTasks([...restored.values()]))
        void persist(async () => {
          for (const task of done) await saveTask(task)
        })
      },
    })
  }, [commit, notify, persist])

  return {
    tasks,
    phase,
    notice,
    saving: pendingWrites > 0,
    lastSavedAt,
    dismissNotice,
    retry: reload,
    replaceAll,
    addTask,
    editTask,
    comment,
    toggle,
    removeTask,
    clearCompleted,
  }
}
