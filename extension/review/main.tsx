import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight, Download } from 'lucide-react'
import { Brand, SourceIcon, notice, plural } from '../../src/ui/common.tsx'
import type { Capture } from '../../src/sources/capture.ts'
import type { Result } from '../readPage.ts'
import { download, sendToTopical } from './handoff.ts'
import '../../src/styles/base.css'
import '../../src/styles/controls.css'
import './review.css'

function Review({ capture }: { capture: Capture }) {
  const [checked, setChecked] = useState(capture.items.map(() => true))
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const items = capture.items.filter((_, i) => checked[i])
  const [includeLinks, setLinks] = useState(true)
  const selected = {
    ...capture,
    items: includeLinks ? items : items.map(({ links: _links, ...item }) => item),
  }
  const authors = [...new Set(capture.items.map((item) => item.author).filter(Boolean))]
  async function send() {
    setBusy(true)
    try {
      await sendToTopical(selected)
      setStatus('Sent to the local tab. Choose a collection there to finish importing.')
    } catch (error) {
      setStatus(notice(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="heading">Review capture</div>
      <div className="muted">{capture.title}</div>
      <div className="row tools">
        <button className="outlined" onClick={() => setChecked(checked.map(() => !items.length))}>
          {items.length ? 'Clear all' : 'Select all'}
        </button>
        {authors.length > 1 && (
          <select
            aria-label="Select one author"
            value=""
            onChange={(e) => setChecked(capture.items.map((item) => item.author === e.target.value))}
          >
            <option disabled value="">
              Select by author
            </option>
            {authors.map((author) => (
              <option value={author} key={author}>
                u/{author}
              </option>
            ))}
          </select>
        )}
        <div className="grow" />
        {items.length} of {plural(checked.length)} selected
      </div>
      {capture.items.some((item) => item.links?.length) && (
        <label className="check">
          <input type="checkbox" checked={includeLinks} onChange={(e) => setLinks(e.target.checked)} />
          Include visible link destinations for review in Topical
        </label>
      )}
      {capture.items.map((item, i) => (
        <div className="entry" key={i}>
          <label className="row check">
            <input
              type="checkbox"
              checked={checked[i]}
              onChange={() => setChecked(checked.map((value, j) => (i === j ? !value : value)))}
            />
            <SourceIcon kind={item.kind} />
            <span>
              {[
                item.kind,
                item.author && 'u/' + item.author,
                item.subreddit && 'r/' + item.subreddit,
                item.date,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </label>
          <div className="entry-title">{item.title}</div>
          <div className="text">{item.text}</div>
          {includeLinks &&
            item.links?.map((link) => (
              <div key={link} className="muted address">
                Links to {link}
              </div>
            ))}
          {item.url && <div className="muted address">{item.url}</div>}
        </div>
      ))}
      <div className="send-area stack">
        <div className="muted" role="status">
          {status ||
            'Review titles, links and text for private details. Send only material you can use. The local app opens at 127.0.0.1:3000.'}
        </div>
        <div className="row">
          <button className="outlined" disabled={!items.length} onClick={() => download(selected)}>
            <Download />
            Save JSON
          </button>
          <button className="primary" disabled={!items.length || busy} onClick={send}>
            {busy ? 'Opening…' : 'Open in Topical'}
            <ArrowUpRight />
          </button>
        </div>
      </div>
    </>
  )
}

async function start() {
  const result: Result | undefined = await chrome.runtime
    .sendMessage({ ticket: location.hash.slice(1) })
    .catch(() => undefined)
  createRoot(document.getElementById('root')!).render(
    <>
      <div className="bar">
        <Brand />
      </div>
      <div className="review stack">
        {result && 'items' in result ? (
          <Review capture={result} />
        ) : (
          <div className="error">
            {result?.error ?? 'Capture expired. Click the extension on the original page again.'}
          </div>
        )}
      </div>
    </>,
  )
}
void start()
