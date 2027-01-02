import { useMemo, useState } from 'react'
import { Check, Search } from 'lucide-react'
import type { Facet, Resource, Scope as Rules, Selection } from '../types.ts'
import {
  choices,
  display,
  evaluate,
  relevantFacets,
  sourceNames,
  labels,
  toggleSelection,
} from '../library/scope.ts'
import { plural } from './common.tsx'

type Props = {
  review?: boolean
  sample?: boolean
  draft: Rules
  resources: Resource[]
  update: (draft: Rules) => void
  cancel: () => void
  save: () => void
  preview?: () => void
  links?: number
  explore?: () => void
}

function Rule({
  facet,
  resources,
  scope,
  change,
  mode,
}: {
  facet: Facet
  resources: Resource[]
  scope: Rules
  change: (selection: Selection) => void
  mode: Selection['mode']
}) {
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(60)
  const rule = scope[facet]
  const active = mode === rule.mode
  const selected = rule[mode]
  const only = mode === 'only'
  const options = useMemo(() => choices(resources, facet, rule), [resources, facet, rule])
  const names = useMemo(() => (facet === 'source' ? sourceNames(resources) : undefined), [resources, facet])
  const nameOf = (key: string) => (names ? (names.get(key) ?? 'Unavailable · ' + key) : display(facet, key))
  const visible = options.filter(([key]) => nameOf(key).toLowerCase().includes(search.toLowerCase()))
  const result = evaluate({ ...scope, [facet]: { ...rule, mode } })
  const total = resources.filter(result.includes).length
  const group = facet === 'kind' ? 'content types' : labels[facet].toLowerCase()

  return (
    <div className={'rule' + (active ? ' active' : '')}>
      <label className="check">
        <input type="radio" checked={active} name="selection" onChange={() => change({ ...rule, mode })} />
        {only ? 'Include only these ' : 'Include all except these '}
        {group}
      </label>
      <div className="muted">
        New {group} {active ? 'will' : 'would'} be {only ? 'excluded' : 'included'}.
      </div>
      {options.length > 8 && (
        <div className="search">
          <Search />
          <input value={search} placeholder={'Find ' + group} onChange={(e) => setSearch(e.target.value)} />
        </div>
      )}
      <div className="rule-options">
        {visible.slice(0, limit).map(([key, count]) => (
          <label className="check" key={key}>
            <input
              type="checkbox"
              disabled={!active}
              checked={selected.includes(key)}
              onChange={() => change(toggleSelection(rule, key))}
            />
            <span className="ellipsis" title={nameOf(key)}>
              {nameOf(key)}
            </span>
            {(facet !== 'source' || !count) && <span className="muted">{count}</span>}
          </label>
        ))}
        {visible.length > limit && <button onClick={() => setLimit(limit + 60)}>More…</button>}
      </div>
      <div className="rule-total">
        {active ? 'Includes ' : 'Would include '}
        {plural(total)} across all filters
      </div>
    </div>
  )
}

export function Scope({
  draft,
  resources,
  update,
  cancel,
  save,
  preview,
  review,
  sample,
  links,
  explore,
}: Props) {
  const facets = relevantFacets(resources, draft)
  const [facet, setFacet] = useState<Facet>(
    () => facets.find((f) => f === 'author' || f === 'subreddit') ?? 'source',
  )
  const count = resources.filter(evaluate(draft).includes).length
  return (
    <div className="scope">
      <div className="scope-content stack">
        <div className="heading">{review ? 'Choose what the chat can use' : 'Collection scope'}</div>
        <div className="muted">
          {sample && 'This sample guide is fictional. '}
          {review
            ? 'Only included sources inform answers. Applying saves all candidates in this browser so you can change the scope later.'
            : 'All filters apply to new answers and shared copies. Inactive lists are saved.'}
          {!!links && (
            <>
              {' '}
              <button className="link" onClick={explore}>
                Explore {plural(links, 'link')} found
              </button>
            </>
          )}
        </div>
        <label className="word-limit row spread">
          Minimum words per source
          <input
            type="number"
            min={0}
            max={100000}
            value={draft.minWords || ''}
            placeholder="Any"
            onChange={(e) =>
              update({ ...draft, minWords: Math.max(0, Math.min(100000, Math.trunc(+e.target.value))) })
            }
          />
        </label>
        <div className="segmented facet-tabs">
          {facets.map((key) => (
            <button key={key} onClick={() => setFacet(key)} aria-pressed={key === facet}>
              {labels[key]}
              {(draft[key].mode === 'only' || draft[key].except.length > 0) && (
                <span aria-label="filtered" className="filter-dot" />
              )}
            </button>
          ))}
        </div>
        {facet === 'source' && (
          <div className="muted">
            A source must pass every active filter. Open a preview to read the full text.
          </div>
        )}
        <div className="rules">
          {(['only', 'except'] as const).map((mode) => (
            <Rule
              key={facet + mode}
              mode={mode}
              scope={draft}
              resources={resources}
              facet={facet}
              change={(rule) => update({ ...draft, [facet]: rule })}
            />
          ))}
        </div>
      </div>
      <div className="scope-foot row">
        <button className="link scope-count" disabled={!preview} onClick={preview}>
          {count} of {resources.length} included
        </button>
        <button onClick={cancel}>Cancel</button>
        <button className="primary" disabled={review && count === 0} onClick={save}>
          <Check />
          {review ? 'Apply & chat' : 'Apply scope'}
        </button>
      </div>
    </div>
  )
}
