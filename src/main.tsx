import { createRoot } from 'react-dom/client'
import { receive } from './ui/Capture.tsx'
import { App } from './App.tsx'
import { load } from './library/storage.ts'
import { example } from './library/collections.ts'
import './styles/base.css'
import './styles/layout.css'
import './styles/chat.css'
import './styles/controls.css'
import './styles/mobile.css'
import './styles/author.css'

const root = createRoot(document.getElementById('root')!)

async function start() {
  const payload = document.getElementById('edition')
  const copy = payload && JSON.parse(payload.textContent ?? '')
  const capture = copy ? undefined : await receive()
  const collection = copy || example()
  const state = !copy && (await load().catch(() => undefined))
  root.render(
    <App
      firstVisit={!state && !copy && !capture}
      capture={capture}
      initial={state || { collections: [collection], active: collection.id }}
      reader={!!copy}
    />,
  )
}

void start()
