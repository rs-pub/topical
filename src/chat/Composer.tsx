import { useState, useRef } from 'react'
import { ArrowUp, Check, ChevronDown, Files, Quote, Sparkles, Square } from 'lucide-react'
import { plural } from '../ui/common.tsx'

export type ModeProps = {
  ai: boolean
  hasModel: boolean
  reader: boolean
  setAI: (ai: boolean) => void
}

type Props = ModeProps & {
  count: number
  ask: (question: string) => void
  showSources: () => void
  stop?: () => void
}

export function Composer({ ai, hasModel, reader, setAI, count, ask, showSources, stop }: Props) {
  const [text, setText] = useState('')
  const [menu, setMenu] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  function submit() {
    if (!count || !text.trim() || stop) return
    ask(text.trim())
    setText('')
    input.current!.style.height = ''
  }
  const ModeIcon = ai ? Sparkles : Quote
  return (
    <div className="composer-wrap">
      <div className="composer">
        <textarea
          ref={input}
          aria-label="Ask a question"
          placeholder="Ask anything about your sources…"
          rows={1}
          disabled={!count}
          maxLength={1000}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            e.target.style.height = 'auto'
            e.target.style.height = e.target.scrollHeight + 'px'
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              submit()
            }
          }}
        />
        <div className="row">
          <div
            className="mode"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setMenu(false)
            }}
          >
            <button aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <ModeIcon />
              {ai ? 'Local AI' : 'Excerpts'}
              <ChevronDown size={14} />
            </button>
            {menu && (
              <div className="popover">
                <button
                  disabled={!hasModel}
                  onClick={() => {
                    setAI(true)
                    setMenu(false)
                  }}
                >
                  <div>
                    Local AI
                    <div className="muted">
                      {hasModel
                        ? 'Generate a cited answer with Qwen.'
                        : reader
                          ? 'Unavailable in an offline copy.'
                          : 'Run npm run model, then reload.'}
                    </div>
                  </div>
                  {ai && <Check />}
                </button>
                <button
                  onClick={() => {
                    setAI(false)
                    setMenu(false)
                  }}
                >
                  <div>
                    Excerpts<div className="muted">Find matching passages instantly.</div>
                  </div>
                  {!ai && <Check />}
                </button>
              </div>
            )}
          </div>
          <button className="source-count" onClick={showSources}>
            <Files />
            {plural(count)}
          </button>
          <div className="grow" />
          {stop ? (
            <button className="send" aria-label="Stop generating" onClick={stop}>
              <Square size={15} fill="currentColor" />
            </button>
          ) : (
            <button
              className="send"
              disabled={!text.trim() || !count}
              aria-label="Send question"
              onClick={submit}
            >
              <ArrowUp size={21} />
            </button>
          )}
        </div>
      </div>
      <div className="disclaimer">
        {ai
          ? 'AI can make mistakes. Check the cited sources.'
          : 'Answers are excerpts from your selected sources.'}
      </div>
    </div>
  )
}
