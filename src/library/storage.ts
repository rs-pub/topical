import { initialScope } from './scope.ts'
import type { Collection } from '../types.ts'

export type Workspace = { collections: Collection[]; active: string; chatId?: string; quotes?: boolean }

// Browser storage lets local imports stay on the reader's machine.
// An extension import may open a second tab. Never let a stale tab
// silently replace the library written by another tab.
let revision = 0
let db: Promise<IDBDatabase> | undefined
function openLibrary() {
  return (db ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('topical', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('workspace')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }))
}

export async function load() {
  const database = await openLibrary()
  return new Promise<Workspace | undefined>((resolve, reject) => {
    const store = database.transaction('workspace').objectStore('workspace')
    const version = store.get('revision')
    version.onsuccess = () => {
      revision = version.result ?? 0
    }
    const read = store.get('current')
    read.onsuccess = () => {
      const workspace: Workspace | undefined = read.result
      // Older libraries lack the per-source and web filters.
      for (const item of workspace?.collections ?? []) item.scope = { ...initialScope(), ...item.scope }
      resolve(workspace)
    }
    read.onerror = () => reject(read.error)
  })
}

export async function save(state: Workspace) {
  const database = await openLibrary()
  return new Promise<void>((resolve, reject) => {
    const write = database.transaction('workspace', 'readwrite')
    const store = write.objectStore('workspace')
    const version = store.get('revision')
    version.onsuccess = () => {
      if ((version.result ?? 0) !== revision) {
        reject(new Error('Library changed in another tab. Reload this tab before making changes.'))
        return
      }
      store.put(state, 'current')
      store.put(revision + 1, 'revision')
      write.oncomplete = () => {
        revision++
        resolve()
      }
    }
    write.onabort = () => reject(write.error)
  })
}
