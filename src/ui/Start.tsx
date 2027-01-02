import { ArrowRight } from 'lucide-react'
import type { Collection } from '../types.ts'
import { Import } from './Import.tsx'
import { Brand } from './common.tsx'

export function Start({ save, sample }: { save: (collection: Collection) => void; sample: () => void }) {
  return (
    <div className="start">
      <div className="row spread start-bar">
        <Brand />
        <button onClick={sample}>
          Try the sample guide <ArrowRight />
        </button>
      </div>
      <div className="start-body">
        <div className="art" aria-hidden="true">
          <svg
            viewBox="0 0 200 124"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle fill="var(--accent)" stroke="none" cx="96" cy="62" r="54" />
            <g transform="rotate(-13 91 62)">
              <rect x="53" y="23" width="70" height="82" rx="6" fill="#7caa87" />
              <rect x="61" y="17" width="70" height="82" rx="6" fill="#fffef4" />
              <path d="M73 31h27M73 40h45m-45 9h38m-38 9h42m-42 9h45m-45 9h27m-27 9h24" />
            </g>
            <path d="M135 79l26 21q6 9-3 11l-29-25Z" fill="currentColor" />
            <circle cx="115" cy="64" r="29" fill="#fafcf1" strokeWidth="5" />
            <path d="M99 59l29-7M99 69l33-8M102 78l26-6" strokeWidth="3" />
            <path
              d="M42 30q1 9 8 9-7 1-8 10-1-9-8-10 7 0 8-9ZM151 21q1 9 8 9-7 1-8 10-1-9-8-10 7 0 8-9Z"
              fill="currentColor"
            />
            <path d="M163 48v8m-4-4h8M30 64v6m-3-3h6" />
          </svg>
        </div>
        <div className="heading">What should this chat know?</div>
        <div className="intro">Start with a source. Choose which parts can inform answers.</div>
        <Import start save={save} close={sample} />
      </div>
    </div>
  )
}
