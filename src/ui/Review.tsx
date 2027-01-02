import { linkedPages } from '../sources/links.ts'
import { useMemo, useState, useRef } from 'react'
import { Files, Plus } from 'lucide-react'
import type { Collection, Resource } from '../types.ts'
import { Scope } from './Scope.tsx'
import { Detail, Sources } from './Sources.tsx'
import { Import } from './Import.tsx'
import { Brand } from './common.tsx'

// Own the entire candidate set until the author applies it. Cancelling drops
// this component, leaving the previously saved collection and chat intact.
export function Review({
  candidate,
  apply,
  cancel,
}: {
  candidate: Collection
  apply: (collection: Collection) => void
  cancel: () => void
}) {
  const [item, setItem] = useState(candidate)
  const links = useMemo(
    () => linkedPages({ resources: item.resources, feeds: item.feeds }).length,
    [item.resources, item.feeds],
  )
  const [adding, add] = useState(false)
  const [detail, open] = useState<Resource>()
  const [preview, show] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  function showSources() {
    show(true)
    requestAnimationFrame(() => panel.current?.querySelector<HTMLInputElement>('input[type=search]')?.focus())
  }

  return (
    <div className="workspace review">
      <div className="main">
        <div className="row review-bar">
          <Brand />
          <input
            aria-label="Collection name"
            value={item.name}
            maxLength={96}
            placeholder="Name this collection"
            onChange={(e) => setItem({ ...item, name: e.target.value })}
          />
          <button onClick={() => add(true)}>
            <Plus />
            Add source
          </button>
          <button className="mobile" aria-label="Show sources" onClick={showSources}>
            <Files />
          </button>
        </div>
        <Scope
          resources={item.resources}
          draft={item.scope}
          review
          sample={item.sample}
          links={links}
          explore={() => add(true)}
          update={(scope) => setItem({ ...item, scope })}
          cancel={cancel}
          preview={showSources}
          save={() => apply({ ...item, name: item.name.trim() || candidate.name })}
        />
      </div>
      {preview && (
        <button className="mobile shade" aria-label="Dismiss preview" onClick={() => show(false)} />
      )}
      <div ref={panel} className={'preview' + (preview ? ' open' : '')}>
        <Sources collection={item} scope={item.scope} busy={false} open={open} close={() => show(false)} />
      </div>
      {detail && (
        <Detail
          item={detail}
          sample={detail.id.startsWith('example-')}
          draft={item.scope}
          editScope={(scope) => setItem({ ...item, scope })}
          close={() => open(undefined)}
        />
      )}
      {adding && (
        <Import
          current={item}
          close={() => add(false)}
          save={(next) => {
            setItem(next)
            add(false)
          }}
        />
      )}
    </div>
  )
}
