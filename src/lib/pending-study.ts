import type { StudySessionInput } from './study-progress'

const DATABASE = 'adaptia-study'
const STORE = 'pending'
const STORAGE_TIMEOUT_MS = 3000

type PendingStudy = { accountId: string; result: StudySessionInput }

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    let timedOut = false
    const timeout = window.setTimeout(() => {
      timedOut = true
      reject(new Error('O navegador demorou para abrir o armazenamento de sessões.'))
    }, STORAGE_TIMEOUT_MS)
    request.onupgradeneeded = () => {
      request.result
        .createObjectStore(STORE, { keyPath: ['accountId', 'result.id'] })
        .createIndex('accountId', 'accountId')
    }
    request.onsuccess = () => {
      window.clearTimeout(timeout)
      if (timedOut) request.result.close()
      else resolve(request.result)
    }
    request.onerror = () => {
      window.clearTimeout(timeout)
      reject(request.error)
    }
  })
}

async function runPendingTransaction<T>(
  mode: IDBTransactionMode,
  perform: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, mode)
      const request = perform(transaction.objectStore(STORE))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error ?? request.error)
    })
  } finally {
    database.close()
  }
}

export function queuePendingStudy(accountId: string, result: StudySessionInput) {
  return runPendingTransaction('readwrite', store => store.put({ accountId, result }))
}

export function getPendingStudies(accountId: string): Promise<PendingStudy[]> {
  return runPendingTransaction('readonly', store => store.index('accountId').getAll(accountId))
}

export function removePendingStudy(accountId: string, sessionId: string) {
  return runPendingTransaction('readwrite', store => store.delete([accountId, sessionId]))
}
