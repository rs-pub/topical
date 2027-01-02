import { useState } from 'react'
import { makeCollection, merge } from '../library/collections.ts'
import { readCapture } from '../sources/capture.ts'
import type { Collection, Resource } from '../types.ts'
import { Modal, plural } from './common.tsx'

export type Incoming = { title: string; resources: Resource[] } | { error: string }

// Only the loopback app asks the extension for a capture. The request is made
// once, before React renders. An incoming message never writes to the library.
export async function receive(): Promise<Incoming | undefined> {
  if (location.origin !== 'http://127.0.0.1:3000') return
  const request = location.hash.match(/^#capture=([a-p]{32})\.([a-f0-9-]{36})$/)
  if (!request) return
  try {
    const payload = await new Promise<{ title: unknown }>((resolve, reject) => {
      const timeout = setTimeout(reject, 12000)
      chrome.runtime.sendMessage(request[1], request[2], (response) => {
        clearTimeout(timeout)
        if (chrome.runtime.lastError || !response) reject()
        else resolve(response)
      })
    })
    return {
      title: typeof payload.title === 'string' ? payload.title.slice(0, 96) : '',
      resources: readCapture(payload),
    }
  } catch {
    return { error: 'Capture unavailable. Reopen the extension or import the saved JSON file.' }
  } finally {
    history.replaceState(null, '', '/')
  }
}

export function CaptureDialog({
  incoming,
  collections,
  save,
  close,
}: {
  incoming: Incoming
  collections: Collection[]
  save: (item: Collection) => void
  close: () => void
}) {
  const [id, select] = useState('')
  const [title, name] = useState('title' in incoming ? incoming.title : '')
  const existing = collections.find((c) => c.id === id)
  return (
    <Modal title="Import from Chrome" close={close}>
      {'error' in incoming ? (
        <div className="error">{incoming.error}</div>
      ) : (
        <div className="stack">
          <div>
            {plural(incoming.resources.length)} from <b>{incoming.title}</b>
          </div>
          <label>
            Destination
            <select className="destination" value={id} onChange={(e) => select(e.target.value)}>
              <option value="">New collection</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          {existing ? (
            <div className="muted">Matching sources will be updated. Your current scope still applies.</div>
          ) : (
            <label>
              Collection name
              <input value={title} maxLength={96} onChange={(e) => name(e.target.value)} />
            </label>
          )}
          <div className="actions">
            <button onClick={close}>Cancel</button>
            <button
              className="primary"
              disabled={!existing && !title.trim()}
              onClick={() => save(merge(existing ?? makeCollection(title.trim()), incoming.resources))}
            >
              Review scope
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}
