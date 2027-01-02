import { newId } from './library/id.ts'
import { useState, useEffect, useMemo } from 'react'
import { X } from 'lucide-react'
import { Toolbar } from './ui/Toolbar.tsx'
import { createIndex } from './retrieval/index.ts'
import { Conversation } from './chat/Conversation.tsx'
import { save, type Workspace } from './library/storage.ts'
import { makeCollection, merge } from './library/collections.ts'
import { discover } from './sources/online.ts'
import { Review } from './ui/Review.tsx'
import { Start } from './ui/Start.tsx'
import { evaluate } from './library/scope.ts'
import { CaptureDialog, type Incoming } from './ui/Capture.tsx'
import { Sidebar } from './ui/Sidebar.tsx'
import { Import } from './ui/Import.tsx'
import { Scope } from './ui/Scope.tsx'
import { Help, Manage, Share as ShareDialog } from './ui/Dialogs.tsx'
import { Detail, Sources } from './ui/Sources.tsx'
import { notice, plural } from './ui/common.tsx'
import type { Chat, Collection, Resource, Scope as Rules, Turn } from './types.ts'

type Modal =
  | 'add'
  | 'capture'
  | 'new'
  | 'help'
  | 'share'
  | { manage: Collection }
  | { detail: Resource; excerpt?: string }
const narrow = () => window.matchMedia('(max-width: 1000px)').matches

export function App({
  initial,
  reader,
  capture,
  firstVisit,
}: {
  initial: Workspace
  reader: boolean
  capture?: Incoming
  firstVisit: boolean
}) {
  const [state, set] = useState(initial)
  const [welcome, start] = useState(firstVisit)
  const [candidate, stage] = useState<Collection>()
  const [left, showLeft] = useState(!narrow())
  const [right, showRight] = useState(!narrow())
  const [modal, open] = useState<Modal | undefined>(capture ? 'capture' : undefined)
  const [draft, edit] = useState<Rules>()
  const [hasModel, setModel] = useState(false)
  const [message, tell] = useState('')
  const [storageError, warn] = useState('')
  const [busy, working] = useState(false)

  const current = state.collections.find((item) => item.id === state.active)!
  const chat = current.chats.find((item) => item.id === state.chatId)
  const included = useMemo(
    () => current.resources.filter(evaluate(current.scope).includes),
    [current.scope, current.resources],
  )
  const index = useMemo(() => createIndex(included), [included])
  const close = () => open(undefined)
  function dismiss() {
    if (narrow()) {
      showLeft(false)
      showRight(false)
    }
  }

  useEffect(() => {
    if (!reader && location.protocol !== 'file:')
      fetch('/api/status')
        .then((r) => r.json())
        .then((data) => setModel(!!data.available))
        .catch(() => {})
    const small = window.matchMedia('(max-width: 1000px)')
    function onChange() {
      showLeft(!small.matches)
      showRight(!small.matches)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) dismiss()
    }
    small.addEventListener('change', onChange)
    document.addEventListener('keydown', escape)
    return () => {
      small.removeEventListener('change', onChange)
      document.removeEventListener('keydown', escape)
    }
  }, [reader])
  useEffect(() => {
    if (!reader && state !== initial)
      save(state)
        .then(() => warn(''))
        .catch((error) => warn(notice(error)))
  }, [state, reader])
  useEffect(() => {
    document.title = current.name + ' · Topical'
  }, [current.name])

  function select(item: Collection, chatId?: string) {
    set((s) => ({ ...s, active: item.id, chatId }))
    dismiss()
    edit(undefined)
    tell('')
  }

  function review(item: Collection) {
    close()
    dismiss()
    if (!item.resources.length) update(item)
    else stage(item)
  }

  function update(item: Collection, chatId?: string) {
    stage(undefined)
    start(false)
    const exists = state.collections.some((c) => c.id === item.id)
    set((s) => ({
      ...s,
      active: item.id,
      chatId,
      collections: exists
        ? s.collections.map((c) => (c.id === item.id ? item : c))
        : [item, ...s.collections],
    }))
    close()
    dismiss()
    edit(undefined)
  }

  function removeCollection(item: Collection) {
    const list = state.collections.filter((c) => c.id !== item.id)
    if (!list.length) list.push(makeCollection('My collection'))
    set({ ...state, collections: list, active: list[0].id, chatId: undefined })
    edit(undefined)
    close()
    dismiss()
  }

  function record(turn: Turn) {
    set((s) => {
      const item = s.collections.find((c) => c.id === current.id)
      if (!item || current.resources !== item.resources || current.scope !== item.scope) return s
      const next: Chat = {
        id: chat?.id ?? newId(),
        turns: [...(chat?.turns ?? []), turn],
        updated: Date.now(),
      }
      const chats = [next, ...item.chats.filter((c) => c.id !== next.id)]
      return {
        ...s,
        chatId: next.id,
        collections: s.collections.map((c) => (c === item ? { ...item, chats } : c)),
      }
    })
  }

  async function refresh() {
    working(true)
    try {
      let refreshed = current
      for (const feed of current.feeds) {
        const result = await discover(feed.source)
        refreshed = merge(refreshed, result.resources, feed.source, result.links)
      }
      set((s) => ({
        ...s,
        collections: s.collections.map((c) =>
          c.id === current.id && c.resources === current.resources
            ? { ...c, resources: refreshed.resources, feeds: refreshed.feeds }
            : c,
        ),
      }))
      tell('Refreshed ' + current.name + '. ' + plural(refreshed.resources.length) + ' available.')
    } catch (e) {
      tell(notice(e))
    } finally {
      working(false)
    }
  }

  if (candidate) return <Review candidate={candidate} apply={update} cancel={() => stage(undefined)} />
  if (welcome) return <Start save={review} sample={() => review(current)} />
  return (
    <div className="workspace">
      {(left || right) && <button className="mobile shade" aria-label="Dismiss panel" onClick={dismiss} />}
      {left && (
        <Sidebar
          current={current}
          state={state}
          reader={reader}
          select={select}
          manage={(item) => open({ manage: item })}
          create={() => open('new')}
          close={() => showLeft(false)}
          help={() => open('help')}
          deleteChat={(id) => {
            if (confirm('Delete this chat?'))
              update(
                { ...current, chats: current.chats.filter((c) => c.id !== id) },
                id === chat?.id ? undefined : chat?.id,
              )
          }}
        />
      )}
      <div className="main">
        <Toolbar
          left={left}
          right={right}
          showLeft={showLeft}
          showRight={showRight}
          editing={!!draft}
          toggleScope={(enabled) => edit(enabled ? (draft ?? current.scope) : undefined)}
          reader={reader}
          hasSources={!!current.resources.length}
          hasSelection={!!included.length}
          newChat={chat ? () => select(current) : undefined}
          share={() => open('share')}
        />
        {storageError && <div className="error">Changes weren’t saved. {storageError}</div>}
        {message && (
          <div className="notice row spread" role="status">
            {message}
            <button className="icon" onClick={() => tell('')}>
              <X />
            </button>
          </div>
        )}
        {draft ? (
          <Scope
            draft={draft}
            resources={current.resources}
            update={edit}
            cancel={() => edit(undefined)}
            preview={right ? undefined : () => showRight(true)}
            save={() => update({ ...current, scope: draft })}
          />
        ) : (
          <Conversation
            index={index}
            key={current.id + (chat?.id ?? '')}
            included={included}
            collection={current}
            chat={chat}
            reader={reader}
            ai={hasModel && !state.quotes}
            hasModel={hasModel}
            setAI={(ai) => set({ ...state, quotes: !ai })}
            record={record}
            showSources={() => showRight(true)}
            add={() => open('add')}
            scope={() => edit(current.scope)}
            cite={({ resourceId, excerpt }) => {
              const detail = current.resources.find((item) => item.id === resourceId)
              if (detail?.text.includes(excerpt)) open({ detail, excerpt })
              else
                open({
                  detail: { id: resourceId, text: excerpt, title: 'Archived citation', kind: 'note' },
                  excerpt,
                })
            }}
          />
        )}
      </div>
      {right && (
        <Sources
          key={current.id}
          collection={current}
          scope={draft ?? current.scope}
          close={() => showRight(false)}
          open={(detail) => open({ detail })}
          add={reader || draft ? undefined : () => open('add')}
          busy={busy}
          refresh={!draft && current.feeds.length ? refresh : undefined}
        />
      )}
      {(modal === 'new' || modal === 'add') && (
        <Import current={modal === 'add' ? current : undefined} close={close} save={review} />
      )}
      {modal === 'capture' && capture && (
        <CaptureDialog incoming={capture} collections={state.collections} save={review} close={close} />
      )}
      {modal === 'help' && <Help reader={reader} close={close} />}
      {modal === 'share' && <ShareDialog current={current} included={included} close={close} />}
      {typeof modal === 'object' && 'manage' in modal && (
        <Manage
          current={modal.manage}
          close={close}
          save={(name) => {
            set((s) => ({
              ...s,
              collections: s.collections.map((c) => (c.id === modal.manage.id ? { ...c, name } : c)),
            }))
            close()
          }}
          remove={() => removeCollection(modal.manage)}
        />
      )}
      {typeof modal === 'object' && 'detail' in modal && (
        <Detail
          item={modal.detail}
          draft={draft}
          editScope={edit}
          close={close}
          excerpt={modal.excerpt}
          sample={modal.detail.id.startsWith('example-')}
          remove={
            reader || draft || !current.resources.includes(modal.detail)
              ? undefined
              : () => {
                  const resources = current.resources.filter((r) => r !== modal.detail)
                  const chats = current.chats.filter(
                    (c) =>
                      !c.turns.some((t) => t.citations.some((cite) => cite.resourceId === modal.detail.id)),
                  )
                  update({ ...current, resources, chats })
                }
          }
        />
      )}
    </div>
  )
}
