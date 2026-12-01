import { useCallback, useEffect, useRef, useState } from 'react'
import { formatDue } from '../lib/date'
import {
  appendEvents,
  deleteTaskWithEvents,
  deleteTasksWithEvents,
  loadEvents,
  loadTasks,
  replaceAllData,
  replaceEvents,
  saveTask,
  saveTaskWithEvents,
} from '../lib/db'
import { makeEvent, seedEvents } from '../lib/events'
import { appendComment, createTask, sortTasks, toggleTask, updateTask } from '../lib/tasks'
import {
  RECURRENCE_LABEL,
  type Task,
  type TaskEvent,
  type TaskFields,
} from '../types'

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
  const [events, setEvents] = useState<TaskEvent[]>([])
  const [phase, setPhase] = useState<LoadPhase>('loading')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [pendingWrites, setPendingWrites] = useState(0)
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null)
  const tasksRef = useRef<Task[]>([])
  const eventsRef = useRef<TaskEvent[]>([])
  const removedIds = useRef(new Set<string>())
  const noticeId = useRef(0)

  const commit = useCallback((next: Task[]) => {
    tasksRef.current = next
    setTasks(next)
  }, [])

  const commitEvents = useCallback((next: TaskEvent[]) => {
    eventsRef.current = next
    setEvents(next)
  }, [])

  const notify = useCallback((message: string, action?: NoticeAction) => {
    noticeId.current += 1
    setNotice({ id: noticeId.current, message, action })
  }, [])

  const dismissNotice = useCallback(() => setNotice(null), [])

  /** A reload is authoritative: used for retry and write-failure recovery. */
  const reload = useCallback(async () => {
    const [storedTasks, storedEvents] = await Promise.all([loadTasks(), loadEvents()])
    removedIds.current.clear()
    commit(sortTasks(storedTasks))
    commitEvents(storedEvents)
    setPhase('ready')
  }, [commit, commitEvents])

  useEffect(() => {
    let cancelled = false
    Promise.all([loadTasks(), loadEvents()])
      .then(([storedTasks, storedEvents]) => {
        if (cancelled) return
        // Keep optimistic work made before hydration finished; last write wins.
        const merged = new Map(storedTasks.map((task) => [task.id, task]))
        for (const task of tasksRef.current) merged.set(task.id, task)
        for (const id of removedIds.current) merged.delete(id)
        removedIds.current.clear()

        const seeded = seedEvents([...merged.values()], storedEvents)
        const history = seeded.length > 0 ? [...storedEvents, ...seeded] : storedEvents
        commit(sortTasks([...merged.values()]))
        commitEvents(history)
        setLastSavedAt(Date.now())
        setPhase('ready')
        if (seeded.length > 0) {
          void appendEvents(seeded).catch(() => {
            notify('Task history could not be saved. Analytics may be incomplete.')
          })
        }
      })
      .catch(() => {
        if (!cancelled) setPhase('error')
      })
    return () => {
      cancelled = true
    }
  }, [commit, commitEvents, notify])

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

  /** History is shown immediately; its task write happens in one transaction. */
  const stageEvents = useCallback(
    (added: TaskEvent[]) => {
      if (added.length === 0) return
      commitEvents([...eventsRef.current, ...added])
    },
    [commitEvents],
  )

  const addTask = useCallback(
    (fields: TaskFields) => {
      const created = createTask(fields)
      const event = makeEvent('created', created)
      commit(sortTasks([created, ...tasksRef.current]))
      stageEvents([event])
      void persist(() => saveTaskWithEvents(created, [event]))
    },
    [commit, persist, stageEvents],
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
      const event = rolledTo
        ? makeEvent('completed', current)
        : makeEvent(task.completed ? 'completed' : 'reopened', task)
      commit(sortTasks(tasksRef.current.map((item) => (item.id === id ? task : item))))
      stageEvents([event])
      void persist(() => saveTaskWithEvents(task, [event]))
      if (rolledTo) {
        notify(`${RECURRENCE_LABEL[current.recurrence]} task moved to ${formatDue(rolledTo)}.`)
      }
    },
    [commit, notify, persist, stageEvents],
  )

  const replaceAll = useCallback(
    (next: Task[], nextEvents?: TaskEvent[]) => {
      const previousTasks = tasksRef.current
      const previousEvents = eventsRef.current
      const sorted = sortTasks(next)
      const base = nextEvents ?? []
      const history = [...base, ...seedEvents(sorted, base)]
      commit(sorted)
      commitEvents(history)
      void persist(() => replaceAllData(sorted, history))
      const noun = sorted.length === 1 ? 'task' : 'tasks'
      notify(`Imported ${sorted.length} ${noun}.`, {
        label: 'Undo',
        run: () => {
          commit(previousTasks)
          commitEvents(previousEvents)
          void persist(() => replaceAllData(previousTasks, previousEvents))
        },
      })
    },
    [commit, commitEvents, notify, persist],
  )

  /** Repairs analytics from the tasks that still exist. */
  const rebuildHistory = useCallback(() => {
    const previousEvents = eventsRef.current
    const currentTasks = tasksRef.current
    const rebuilt = seedEvents(currentTasks)
    commitEvents(rebuilt)
    void persist(() => replaceEvents(rebuilt))
    const noun = currentTasks.length === 1 ? 'task' : 'tasks'
    notify(`Analytics rebuilt from ${currentTasks.length} ${noun}.`, {
      label: 'Undo',
      run: () => {
        commitEvents(previousEvents)
        void persist(() => replaceEvents(previousEvents))
      },
    })
  }, [commitEvents, notify, persist])

  const removeTask = useCallback(
    (id: string) => {
      const target = tasksRef.current.find((task) => task.id === id)
      if (!target) return
      const event = makeEvent('deleted', target)
      removedIds.current.add(id)
      commit(tasksRef.current.filter((task) => task.id !== id))
      stageEvents([event])
      void persist(() => deleteTaskWithEvents(id, [event]))
      notify('Task deleted.', {
        label: 'Undo',
        run: () => {
          removedIds.current.delete(target.id)
          commit(sortTasks([target, ...tasksRef.current]))
          void persist(() => saveTask(target))
        },
      })
    },
    [commit, notify, persist, stageEvents],
  )

  const clearCompleted = useCallback(() => {
    const done = tasksRef.current.filter((task) => task.completed)
    if (done.length === 0) return
    const events = done.map((task) => makeEvent('deleted', task))
    for (const task of done) removedIds.current.add(task.id)
    commit(tasksRef.current.filter((task) => !task.completed))
    stageEvents(events)
    void persist(() => deleteTasksWithEvents(done.map((task) => task.id), events))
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
  }, [commit, notify, persist, stageEvents])

  return {
    tasks,
    events,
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
    rebuildHistory,
  }
}
