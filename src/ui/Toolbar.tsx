import { MessageCircle, PanelLeftOpen, PanelRight, Share, SlidersHorizontal, SquarePen } from 'lucide-react'

type Props = {
  left: boolean
  right: boolean
  showLeft: (value: boolean) => void
  showRight: (value: boolean) => void
  editing: boolean
  toggleScope: (value: boolean) => void
  reader: boolean
  hasSources: boolean
  hasSelection: boolean
  newChat?: () => void
  share: () => void
}

export function Toolbar({
  left,
  right,
  showLeft,
  showRight,
  editing,
  toggleScope,
  reader,
  hasSources,
  hasSelection,
  newChat,
  share,
}: Props) {
  return (
    <div className="topbar row">
      {!left && (
        <button className="icon" aria-label="Open sidebar" onClick={() => showLeft(true)}>
          <PanelLeftOpen />
        </button>
      )}
      <button className="tab" aria-pressed={!editing} onClick={() => toggleScope(false)}>
        <MessageCircle />
        Chat
      </button>
      {!reader && (
        <button
          className="tab"
          disabled={!hasSources}
          aria-pressed={editing}
          onClick={() => toggleScope(true)}
        >
          <SlidersHorizontal />
          Scope
        </button>
      )}
      <div className="grow" />
      {newChat && !editing && (
        <button className="icon" aria-label="Start new chat" title="New chat" onClick={newChat}>
          <SquarePen />
        </button>
      )}
      {!reader && (
        <button className="share" disabled={!hasSelection || editing} onClick={share} aria-label="Share">
          <Share />
          <span>Share</span>
        </button>
      )}
      <button
        className="icon"
        aria-label="Toggle sources"
        aria-expanded={right}
        onClick={() => showRight(!right)}
      >
        <PanelRight size={19} />
      </button>
    </div>
  )
}
