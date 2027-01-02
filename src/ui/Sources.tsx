import { useState } from 'react'
import { ArrowUpRight, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react'
import { labels, evaluate, toggleSelection } from '../library/scope.ts'
import type { Collection, Resource, Scope } from '../types.ts'
import { Modal, SourceIcon } from './common.tsx'

type Props = {
  collection: Collection
  scope: Scope
  open: (resource: Resource) => void
  close: () => void
  add?: () => void
  refresh?: () => void
  busy: boolean
}

export function Sources({ collection, scope, open, close, add, refresh, busy }: Props) {
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(80)
  const [filter, setFilter] = useState('all')
  const check = evaluate(scope)
  const list = collection.resources
  const included = list.filter(check.includes).length
  const filtered = included < list.length
  const query = search.toLowerCase().trim()
  const shown = list.filter((item) => {
    if (filtered && filter !== 'all' && check.includes(item) !== (filter === 'in')) return false
    return (
      !query ||
      [item.title, item.author, item.subreddit, item.url, item.text].some((s) =>
        s?.toLowerCase().includes(query),
      )
    )
  })

  return (
    <div className="sources-panel">
      <div className="sources-title row">
        Sources <span className="count">{list.length}</span>
        <div className="grow" />
        {refresh && (
          <button className="icon" disabled={busy} title="Refresh online sources" onClick={refresh}>
            <RefreshCw className={busy ? 'spin' : ''} />
          </button>
        )}
        {add && (
          <button className="mini" onClick={add}>
            <Plus />
            Add
          </button>
        )}
        <button className="icon mobile" aria-label="Close sources" onClick={close}>
          <X />
        </button>
      </div>
      <div className="search">
        <Search />
        <input
          type="search"
          aria-label="Search sources"
          placeholder="Search sources"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {filtered && (
        <div className="segmented">
          {Object.entries({
            all: 'All',
            in: 'Included ' + included,
            out: 'Excluded ' + (list.length - included),
          }).map(([key, name]) => (
            <button key={key} onClick={() => setFilter(key)} aria-pressed={filter === key}>
              {name}
            </button>
          ))}
        </div>
      )}
      <div className="sources-list">
        {shown.slice(0, limit).map((resource) => {
          const reasons = check.excludedBy(resource).map((key) => (key === 'length' ? 'Length' : labels[key]))
          return (
            <button
              className={'source-row' + (reasons.length ? ' excluded' : '')}
              key={resource.id}
              onClick={() => open(resource)}
            >
              <SourceIcon kind={resource.kind} />
              <div className="source-label">
                <div className="ellipsis">{resource.title}</div>
                <div className="row sub">
                  {reasons.length ? (
                    'Excluded · ' + reasons.join(', ')
                  ) : (
                    <>
                      <span>
                        {resource.kind === 'note' && resource.url
                          ? URL.parse(resource.url)?.hostname
                          : resource.kind}
                      </span>
                      {resource.author && (
                        <>
                          <i /> <span className="ellipsis">u/{resource.author}</span>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            </button>
          )
        })}
        {shown.length > limit && (
          <button className="outlined" onClick={() => setLimit(limit + 80)}>
            Show more
          </button>
        )}
        {!shown.length && (
          <div className="muted empty">
            {list.length ? 'No matching sources.' : 'Add your first source to start chatting.'}
          </div>
        )}
      </div>
    </div>
  )
}

export function Detail({
  item,
  excerpt,
  close,
  remove,
  draft,
  editScope,
  sample,
}: {
  item: Resource
  excerpt?: string
  close: () => void
  remove?: () => void
  draft?: Scope
  editScope?: (rules: Scope) => void
  sample?: boolean
}) {
  const [confirm, setConfirm] = useState(false)
  const excluded = draft ? evaluate(draft).excludedBy(item) : []
  const otherFilters = excluded
    .filter((key) => key !== 'source')
    .map((key) => (key === 'length' ? 'Length' : labels[key]))
  const index = excerpt ? item.text.indexOf(excerpt) : -1
  return (
    <Modal title="Source details" close={close} wide>
      <div className="stack">
        <div className="row">
          <SourceIcon kind={item.kind} />
          <div>
            {[
              item.kind,
              item.author && 'u/' + item.author,
              item.subreddit && 'r/' + item.subreddit,
              item.date && new Date(item.date).toLocaleDateString(),
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </div>
        <div className="detail-title">{item.title}</div>
        {sample && <div className="muted">Fictional example from the sample collection.</div>}
        <div className="source-text">
          {excerpt && index >= 0 ? (
            <>
              {item.text.slice(0, index)}
              <mark
                ref={(el) => {
                  if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'center' }))
                }}
              >
                {excerpt}
              </mark>
              {item.text.slice(index + excerpt.length)}
            </>
          ) : (
            item.text
          )}
        </div>
        {draft &&
          editScope &&
          (otherFilters.length ? (
            <div className="muted">
              Excluded by {otherFilters.join(', ')}. Adjust those filters before including this source.
            </div>
          ) : (
            <button
              className="outlined"
              onClick={() => {
                editScope({ ...draft, source: toggleSelection(draft.source, item.id) })
                close()
              }}
            >
              {excluded.length ? 'Include this source' : 'Exclude this source'}
            </button>
          ))}
        <div className="row spread">
          {item.url && (
            <a href={item.url} target="_blank" rel="noreferrer">
              {item.kind === 'note' ? 'View original page' : 'View on Reddit'} <ArrowUpRight />
            </a>
          )}
          {remove && (
            <button className="danger" onClick={() => (confirm ? remove() : setConfirm(true))}>
              <Trash2 />
              {confirm ? 'Confirm removal' : 'Remove source'}
            </button>
          )}
        </div>
        {confirm && (
          <div className="error">
            This removes the source and chats citing it. A refresh may restore the source.
          </div>
        )}
      </div>
    </Modal>
  )
}
