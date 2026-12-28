import type { StudySessionInput } from './study-progress'

const DATABASE = 'adaptia-study'
const STORE = 'pending'

type PendingStudy = { accountId: string; result: StudySessionInput }

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => {
      request.result
        .createObjectStore(STORE, { keyPath: ['accountId', 'result.id'] })
        .createIndex('accountId', 'accountId')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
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
