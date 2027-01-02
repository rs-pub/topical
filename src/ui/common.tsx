import { useEffect, useRef, type ReactNode } from 'react'
import { FileText, X } from 'lucide-react'
import type { Resource } from '../types.ts'

export function Brand() {
  return (
    <div className="brand">
      <svg width="33" height="32" viewBox="0 0 33 32" fill="currentColor">
        <path d="M7 2h26l-4 7H3zm4 10h16l-4 7H7zm-5 10h15l-4 7H2z" />
      </svg>
      Topical
    </div>
  )
}

export function SourceIcon({ kind }: Pick<Resource, 'kind'>) {
  if (kind === 'note')
    return (
      <span className="note-icon">
        <FileText size={16} />
      </span>
    )
  return (
    <svg className="reddit" viewBox="0 0 32 32" width="26" height="26" aria-label="Reddit">
      <circle cx="16" cy="16" r="16" fill="#ff571f" />
      <g fill="white">
        <path d="m16 13 1.6-6 5 1" fill="none" stroke="white" strokeWidth="1.35" strokeLinejoin="round" />
        <circle cx="23" cy="8" r="2" />
        <circle cx="7.5" cy="16" r="2.7" />
        <circle cx="24.5" cy="16" r="2.7" />
        <ellipse cx="16" cy="18" rx="9.4" ry="6.45" />
      </g>
      <g fill="#ff571f">
        <circle cx="12.3" cy="17.1" r="1.45" />
        <circle cx="19.7" cy="17.1" r="1.45" />
        <path
          stroke="#ff571f"
          fill="none"
          strokeWidth="1.1"
          strokeLinecap="round"
          d="M12.7 20.6q3.1 2.5 6.6 0"
        />
      </g>
    </svg>
  )
}

export function Modal({
  title,
  children,
  close,
  wide,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      className={wide ? 'wide' : ''}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modal-inside">
        <div className="row spread modal-title">
          {title}
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function notice(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}

export function plural(n: number, word = 'source') {
  return n.toLocaleString() + ' ' + word + (n === 1 ? '' : 's')
}
