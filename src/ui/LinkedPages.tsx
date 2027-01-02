import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { linkedPages } from '../sources/links.ts'
import { plural } from './common.tsx'

export function LinkedPages({
  pages,
  select,
  busy,
}: {
  pages: ReturnType<typeof linkedPages>
  select: (url: string) => void
  busy: boolean
}) {
  const [query, setQuery] = useState('')
  const [limit, more] = useState(30)
  const visible = pages.filter(({ url, from }) =>
    (url + ' ' + from).toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <div className="links">
      <b>{plural(pages.length, 'link')} found</b>
      <div className="muted">
        Pick an address, then choose <b>Review scope</b> to read that page.
      </div>
      {pages.length > 5 && (
        <input
          type="search"
          placeholder="Find by domain, path or source"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}
      <div className="link-list">
        {visible.slice(0, limit).map(({ url, from }) => (
          <div className="row" key={url}>
            <button type="button" title={url} disabled={busy} onClick={() => select(url)}>
              <span>{url.slice(8)}</span>
              <span className="muted ellipsis">From {from}</span>
            </button>
            <a href={url} target="_blank" rel="noreferrer" aria-label={'Open ' + url + ' in a new tab'}>
              <ArrowUpRight />
            </a>
          </div>
        ))}
        {!visible.length && <div className="muted empty">No matching links.</div>}
        {visible.length > limit && (
          <button type="button" onClick={() => more(limit + 30)}>
            More…
          </button>
        )}
      </div>
    </div>
  )
}
