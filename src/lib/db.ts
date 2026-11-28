import type { Task } from '../types'
import { isTask } from './tasks'

const DB_NAME = 'tasklight'
const DB_VERSION = 1
const STORE = 'tasks'

let connection: Promise<IDBDatabase> | null = null

function openDatabase(): Promise<IDBDatabase> {
  if (connection) return connection

  connection = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('This browser does not expose IndexedDB.'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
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

export async function saveTask(task: Task): Promise<void> {
  const db = await openDatabase()
  const transaction = db.transaction(STORE, 'readwrite')
  transaction.objectStore(STORE).put(task)
  await transactionDone(transaction)
}

export async function deleteTask(id: string): Promise<void> {
  const db = await openDatabase()
  const transaction = db.transaction(STORE, 'readwrite')
  transaction.objectStore(STORE).delete(id)
  await transactionDone(transaction)
}

export async function replaceAllTasks(tasks: Task[]): Promise<void> {
  const db = await openDatabase()
  const transaction = db.transaction(STORE, 'readwrite')
  const store = transaction.objectStore(STORE)
  store.clear()
  for (const task of tasks) store.put(task)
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
