import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Sparkles } from 'lucide-react'
import type { createIndex } from '../retrieval/index.ts'
import type { Chat, Citation, Collection, Resource, Turn } from '../types.ts'
import { askAI } from '../library/api.ts'
import { Welcome } from './Welcome.tsx'
import { Composer, type ModeProps } from './Composer.tsx'

type Props = ModeProps & {
  index: ReturnType<typeof createIndex>
  collection: Collection
  included: Resource[]
  chat?: Chat
  cite: (citation: Citation) => void
  record: (turn: Turn) => void
  showSources: () => void
  add: () => void
  scope: () => void
}

function Reply({ turn, cite }: { turn: Turn; cite: Props['cite'] }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    await navigator.clipboard.writeText(turn.text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }
  return (
    <>
      <div className="bubble">{turn.question}</div>
      <div className="row answer-label">
        <Sparkles />
        Topical<span>{turn.engine === 'AI' ? 'Local AI' : 'Excerpts'}</span>
        {navigator.clipboard && (
          <button className="icon" aria-label="Copy answer" onClick={copy}>
            {copied ? <Check /> : <Copy />}
          </button>
        )}
      </div>
      <div className="answer">
        {turn.text.split(/(\[\d+\])/g).map((part, i) => {
          const index = Number(part.slice(1, -1))
          const citation = turn.citations[index - 1]
          if (i % 2 === 0 || !citation) return part
          return (
            <button
              className="citation"
              key={i}
              aria-label={'View citation ' + index}
              title={citation.excerpt}
              onClick={() => cite(citation)}
            >
              {index}
            </button>
          )
        })}
      </div>
    </>
  )
}

export function Conversation(props: Props) {
  const { included, chat, ai, record, cite } = props
  const [pending, setPending] = useState<{ question: string; citation: Citation }>()
  const [error, setError] = useState('')
  const scroll = useRef<HTMLDivElement>(null)
  const controller = useRef<AbortController | null>(null)
  const { index } = props

  useEffect(
    () => () => {
      controller.current?.abort()
    },
    [],
  )
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight
  }, [chat, pending])

  async function ask(question: string) {
    if (pending || !included.length) return
    const previous = chat?.turns.at(-1)?.question ?? ''
    const match = index.ask(question, previous)
    setError('')
    const turn: Turn = { ...match, engine: 'Excerpts', question }
    if (ai && match.citations.length) {
      setPending({ question, citation: match.citations[0] })
      const request = new AbortController()
      controller.current = request
      try {
        const { text } = await askAI(question, previous, match, request.signal)
        turn.text = text
        turn.engine = 'AI'
      } catch {
        if (!request.signal.aborted)
          setError('Local AI couldn’t produce a cited answer. Showing matching excerpts.')
      } finally {
        setPending(undefined)
      }
      if (request.signal.aborted) return
    }
    record(turn)
  }

  return (
    <div className="conversation">
      <div className="transcript" ref={scroll}>
        {chat || pending ? (
          <div className="thread" aria-live="polite">
            {chat?.turns.map((turn, i) => (
              <Reply key={i} turn={turn} cite={cite} />
            ))}
            {pending && (
              <>
                <div className="bubble">{pending.question}</div>
                <div className="row thinking">
                  <Sparkles />
                  Writing a local answer…
                </div>
                <button className="preview-passage" onClick={() => cite(pending.citation)}>
                  <b>Matching passage</b>
                  {pending.citation.excerpt}
                </button>
              </>
            )}
            {error && <div className="muted">{error}</div>}
          </div>
        ) : (
          <Welcome {...props} ask={ask} />
        )}
      </div>
      <Composer
        {...props}
        ask={ask}
        count={included.length}
        stop={pending ? () => controller.current?.abort() : undefined}
      />
    </div>
  )
}
