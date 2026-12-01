import type { Task, TaskEvent } from '../types'
import { isTaskEvent, seedEvents } from './events'
import { isTask } from './tasks'

const DB_NAME = 'tasklight'
const DB_VERSION = 2
const STORE = 'tasks'
const EVENT_STORE = 'events'

let connection: Promise<IDBDatabase> | null = null

function openDatabase(): Promise<IDBDatabase> {
  if (connection) return connection

  connection = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('This browser does not expose IndexedDB.'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (upgradeEvent) => {
      const db = request.result
      const transaction = request.transaction
      if (!transaction) return

      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }

      let eventStore: IDBObjectStore
      if (db.objectStoreNames.contains(EVENT_STORE)) {
        eventStore = transaction.objectStore(EVENT_STORE)
      } else {
        eventStore = db.createObjectStore(EVENT_STORE, { keyPath: 'id' })
      }
      if (!eventStore.indexNames.contains('at')) {
        eventStore.createIndex('at', 'at')
      }
      if (!eventStore.indexNames.contains('taskId')) {
        eventStore.createIndex('taskId', 'taskId')
      }

      // First upgrade to v2: keep the history we can recover from tasks.
      if (upgradeEvent.oldVersion < 2) {
        const tasksRequest = transaction.objectStore(STORE).getAll()
        tasksRequest.onsuccess = () => {
          const tasks = (tasksRequest.result as unknown[]).filter(isTask)
          for (const event of seedEvents(tasks)) eventStore.put(event)
        }
      }
    }

    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => {
        db.close()
        connection = null
      }
      resolve(db)
    }

    request.onerror = () => {
      connection = null
      reject(request.error ?? new Error('Could not open the task database.'))
    }

    request.onblocked = () => {
      connection = null
      reject(
        new Error('The task database is blocked. Close other tasklight tabs and retry.'),
      )
    }
  })

  return connection
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Database request failed.'))
  })
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('Database transaction failed.'))
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('Database transaction was aborted.'))
  })
}

export async function loadTasks(): Promise<Task[]> {
  const db = await openDatabase()
  const transaction = db.transaction(STORE, 'readonly')
  const rows = await requestResult(transaction.objectStore(STORE).getAll())
  await transactionDone(transaction)
  return rows.filter(isTask).map((task) => ({
    ...task,
    bio: task.bio ?? '',
    comments: task.comments ?? [],
  }))
}

export async function loadEvents(): Promise<TaskEvent[]> {
  const db = await openDatabase()
  const transaction = db.transaction(EVENT_STORE, 'readonly')
  const rows = await requestResult(transaction.objectStore(EVENT_STORE).getAll())
  await transactionDone(transaction)
  return rows
    .filter(isTaskEvent)
    .sort((a, b) => a.at.localeCompare(b.at))
}

export async function saveTask(task: Task): Promise<void> {
  const db = await openDatabase()
  const transaction = db.transaction(STORE, 'readwrite')
  transaction.objectStore(STORE).put(task)
  await transactionDone(transaction)
}

/** One transaction keeps a task change and its history event in sync. */
export async function saveTaskWithEvents(
  task: Task,
  events: TaskEvent[],
): Promise<void> {
  const db = await openDatabase()
  const transaction = db.transaction([STORE, EVENT_STORE], 'readwrite')
  transaction.objectStore(STORE).put(task)
  const eventStore = transaction.objectStore(EVENT_STORE)
  for (const event of events) eventStore.put(event)
  await transactionDone(transaction)
}

export async function deleteTaskWithEvents(
  id: string,
  events: TaskEvent[],
): Promise<void> {
  const db = await openDatabase()
  const transaction = db.transaction([STORE, EVENT_STORE], 'readwrite')
  transaction.objectStore(STORE).delete(id)
  const eventStore = transaction.objectStore(EVENT_STORE)
  for (const event of events) eventStore.put(event)
  await transactionDone(transaction)
}

export async function deleteTasksWithEvents(
  ids: string[],
  events: TaskEvent[],
): Promise<void> {
  if (ids.length === 0) return
  const db = await openDatabase()
  const transaction = db.transaction([STORE, EVENT_STORE], 'readwrite')
  const taskStore = transaction.objectStore(STORE)
  const eventStore = transaction.objectStore(EVENT_STORE)
  for (const id of ids) taskStore.delete(id)
  for (const event of events) eventStore.put(event)
  await transactionDone(transaction)
}

export async function appendEvents(events: TaskEvent[]): Promise<void> {
  if (events.length === 0) return
  const db = await openDatabase()
  const transaction = db.transaction(EVENT_STORE, 'readwrite')
  const store = transaction.objectStore(EVENT_STORE)
  for (const event of events) store.put(event)
  await transactionDone(transaction)
}

export async function deleteTask(id: string): Promise<void> {
  const db = await openDatabase()
  const transaction = db.transaction(STORE, 'readwrite')
  transaction.objectStore(STORE).delete(id)
  await transactionDone(transaction)
}

export async function replaceEvents(events: TaskEvent[]): Promise<void> {
  const db = await openDatabase()
  const transaction = db.transaction(EVENT_STORE, 'readwrite')
  const eventStore = transaction.objectStore(EVENT_STORE)
  eventStore.clear()
  for (const event of events) eventStore.put(event)
  await transactionDone(transaction)
}

export async function replaceAllData(
  tasks: Task[],
  events: TaskEvent[],
): Promise<void> {
  const db = await openDatabase()
  const transaction = db.transaction([STORE, EVENT_STORE], 'readwrite')
  const taskStore = transaction.objectStore(STORE)
  const eventStore = transaction.objectStore(EVENT_STORE)
  taskStore.clear()
  eventStore.clear()
  for (const task of tasks) taskStore.put(task)
  for (const event of events) eventStore.put(event)
  await transactionDone(transaction)
}

export async function deleteTasks(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const db = await openDatabase()
  const transaction = db.transaction(STORE, 'readwrite')
  const store = transaction.objectStore(STORE)
  for (const id of ids) store.delete(id)
  await transactionDone(transaction)
}
