import { useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import type { Collection, Resource } from '../types.ts'
import { download, edition } from '../library/share.ts'
import { Modal, notice, plural } from './common.tsx'

declare const __NOTICES__: string

type Dialog = { close: () => void }

export function Share({ current, included, close }: Dialog & { current: Collection; included: Resource[] }) {
  const [error, setError] = useState('')
  return (
    <Modal title="Share collection" close={close}>
      <div className="stack">
        <div className="detail-title">{current.name}</div>
        <div>
          Download a standalone HTML file for your readers. Anyone with the file can read all{' '}
          {plural(included.length)} and ask questions in Excerpts mode without an account or internet
          connection.
        </div>
        <div className="muted">
          Includes full text, attribution and original links. Chat history, excluded sources and the AI model
          stay out. Only share material you have permission to distribute.
        </div>
        {error && <div className="error">{error}</div>}
        <button
          className="primary"
          onClick={() => download(edition(current, included)).catch((error) => setError(notice(error)))}
        >
          <Download />
          Download offline reader
        </button>
      </div>
    </Modal>
  )
}

export function Manage({
  current,
  close,
  save,
  remove,
}: Dialog & {
  current: Collection
  save: (name: string) => void
  remove: () => void
}) {
  const [name, setName] = useState(current.name)
  const [deleting, setDeleting] = useState(false)
  return (
    <Modal title="Manage collection" close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) save(name.trim())
        }}
      >
        <label>
          Collection name
          <input value={name} autoFocus maxLength={96} onChange={(e) => setName(e.target.value)} />
        </label>
        {deleting && (
          <div className="error">
            This deletes the collection, its sources and all its chats on this browser.
          </div>
        )}
        <div className="row spread">
          <button type="button" className="danger" onClick={() => (deleting ? remove() : setDeleting(true))}>
            <Trash2 />
            {deleting ? 'Confirm deletion' : 'Delete collection'}
          </button>
          <button className="primary" disabled={!name.trim()}>
            Save name
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function Help({ close, reader }: Dialog & { reader: boolean }) {
  return (
    <Modal title="How it works" close={close}>
      <div className="stack">
        {reader ? (
          <div>
            This offline copy searches the sources included by the author. Chats last until you close or
            reload this page. For AI answers, import this HTML file in a local installation of Topical.
          </div>
        ) : (
          <>
            <div>
              <b>Start a collection</b> with a link, Reddit username, account export or your own text. The
              balcony herb garden sample is fictional.
            </div>
            <div>
              <b>Topical Capture for Chrome</b> lets you review loaded posts, comments or highlighted text.
              Open the selection in the local app or import its JSON file here.
            </div>
            <div>
              <b>Set the scope</b> before saving. Choose authors, subreddits, domains, folders, types or
              individual sources. The refresh icon in Sources reloads connected pages and Reddit listings
              using the same filters.
            </div>
            <div>
              <b>Local AI</b> sends your question, previous question and matching excerpts to this Topical
              server for generation. No paid API is used. Excerpts mode stays in the browser.
            </div>
            <div>
              <b>Your library and chat history</b> live in this browser’s site data. Clearing it removes them.
              Old chats retain the answers and quotes from their original scope.
            </div>
          </>
        )}
        <div>
          <b>Check a citation</b> by clicking its number. Try “Give me an overview” or narrow a question with
          u/username or r/subreddit. Search uses English keywords and can miss paraphrases.
        </div>
        <div className="notices">{__NOTICES__}</div>
      </div>
    </Modal>
  )
}
