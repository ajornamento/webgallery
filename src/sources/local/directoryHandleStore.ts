const DB_NAME = 'webgallery'
const STORE_NAME = 'handles'
const RECENT_KEY = 'recent-local-folder'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('IndexedDB를 열지 못했습니다.'))
  })
}

export async function saveRecentDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(handle, RECENT_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('핸들 저장에 실패했습니다.'))
    })
  } finally {
    db.close()
  }
}

export async function loadRecentDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
  const db = await openDb()
  try {
    return await new Promise<FileSystemDirectoryHandle | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(RECENT_KEY)
      req.onsuccess = () => resolve((req.result as FileSystemDirectoryHandle | undefined) ?? null)
      req.onerror = () => reject(req.error ?? new Error('핸들을 불러오지 못했습니다.'))
    })
  } finally {
    db.close()
  }
}

export async function clearRecentDirectoryHandle(): Promise<void> {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(RECENT_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('핸들 삭제에 실패했습니다.'))
    })
  } finally {
    db.close()
  }
}
