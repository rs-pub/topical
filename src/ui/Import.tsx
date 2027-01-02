import { linkedPages } from '../sources/links.ts'
import { LinkedPages } from './LinkedPages.tsx'
import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Clipboard, FileUp, Globe, Upload } from 'lucide-react'
import { readFiles, readText } from '../sources/index.ts'
import { discover } from '../sources/online.ts'
import { makeCollection, merge } from '../library/collections.ts'
import type { Collection } from '../types.ts'
import { Modal, notice } from './common.tsx'

const tabs = { Link: Globe, 'Import files': FileUp, 'Paste text': Clipboard }

export function Import({
  close,
  save,
  current,
  start,
}: {
  close: () => void
  save: (collection: Collection) => void
  start?: boolean
  current?: Collection
}) {
  const pages = useMemo(() => (current ? linkedPages(current) : []), [current])
  const [tab, setTab] = useState<keyof typeof tabs>('Link')
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [title, setTitle] = useState('')
  const [address, setAddress] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [empty, setEmpty] = useState(false)

  const [importRequest] = useState(() => new AbortController())
  useEffect(() => () => importRequest.abort(), [importRequest])
  function cancel() {
    importRequest.abort()
    close()
  }

  async function submit() {
    setError('')
    setBusy(true)
    try {
      const target = current ?? makeCollection(name.trim() || 'Untitled collection')
      function defaultName(suggestion: string) {
        if (!current && !name.trim()) target.name = suggestion.slice(0, 96)
      }
      if (empty) save(target)
      else if (tab === 'Link') {
        const {
          resources,
          source,
          title: pageName,
          links,
        } = await discover(address.trim(), importRequest.signal)
        defaultName(pageName)
        if (!importRequest.signal.aborted) save(merge(target, resources, source, links))
      } else {
        const resources = tab === 'Import files' ? await readFiles(files) : readText(text, title)
        defaultName(
          tab === 'Import files' ? files[0].name.replace(/\.[^.]+$/, '') : title.trim() || resources[0].title,
        )
        if (!importRequest.signal.aborted) save(merge(target, resources))
      }
    } catch (error) {
      setError(notice(error))
      setBusy(false)
    }
  }
  const ready =
    empty || (tab === 'Link' ? address.trim() : tab === 'Import files' ? files.length : text.trim())
  const form = (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready && !busy) void submit()
      }}
    >
      {!current && !start && (
        <label>
          Collection name
          <input
            placeholder="e.g. My garden journal"
            value={name}
            maxLength={96}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
      )}
      {!empty && (
        <>
          <div className="segmented">
            {Object.entries(tabs).map(([label, Icon]) => (
              <button
                type="button"
                key={label}
                disabled={busy}
                aria-pressed={tab === label}
                onClick={() => {
                  setTab(label as keyof typeof tabs)
                  setError('')
                }}
              >
                <Icon />
                {label}
              </button>
            ))}
          </div>
          {tab === 'Link' && (
            <>
              <label>
                Web link or Reddit username
                <input
                  autoFocus={!start}
                  disabled={busy}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="https://example.org/guide, u/author or r/community"
                />
              </label>
              <div className="muted">
                Read one public page, a Reddit thread or up to 100 entries from a profile or subreddit. Choose
                what can inform answers before saving.
              </div>
              {pages.length > 0 && (
                <LinkedPages
                  pages={pages}
                  busy={busy}
                  select={(link) => {
                    setError('')
                    setAddress(link)
                  }}
                />
              )}
            </>
          )}
          {tab === 'Import files' && (
            <>
              <label
                className="drop"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  setFiles([...e.dataTransfer.files])
                }}
              >
                <Upload size={24} />
                {files.length ? files.map((file) => file.name).join(', ') : 'Choose files or drop them here'}
                <input
                  type="file"
                  multiple
                  accept=".csv,.zip,.json,.md,.txt,.markdown,.html"
                  onChange={(e) => setFiles([...(e.target.files ?? [])])}
                />
                <span className="muted">
                  Reddit ZIP or CSV · Chrome or Reddit JSON · Markdown · TXT · Topical HTML · 64 MiB
                </span>
              </label>
              <div className="muted">
                Use your{' '}
                <a href="https://www.reddit.com/settings/data-request" target="_blank" rel="noreferrer">
                  Reddit data export
                  <ArrowUpRight size={13} />
                </a>
                . Only posts.csv and comments.csv are read from the ZIP. Files stay in your browser.
              </div>
            </>
          )}
          {tab === 'Paste text' && (
            <>
              <label>
                Source title (optional)
                <input
                  value={title}
                  maxLength={160}
                  placeholder="e.g. Basil care"
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label>
                Content
                <textarea
                  rows={6}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Paste a post, comment, article or notes. Markdown headings split a document into sources."
                />
              </label>
            </>
          )}
        </>
      )}
      {!current && !start && (
        <label className="check">
          <input
            type="checkbox"
            checked={empty}
            disabled={busy}
            onChange={(e) => {
              setEmpty(e.target.checked)
              setError('')
            }}
          />
          Start with an empty collection
        </label>
      )}
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      <div className="actions">
        {!start && (
          <button type="button" onClick={cancel}>
            Cancel
          </button>
        )}
        <button disabled={!ready || busy} className="primary">
          {busy ? 'Reading…' : empty ? 'Create collection' : 'Review scope'}
        </button>
      </div>
    </form>
  )
  if (start) return form
  return (
    <Modal title={current ? 'Add sources' : 'New collection'} close={cancel}>
      {form}
    </Modal>
  )
}
