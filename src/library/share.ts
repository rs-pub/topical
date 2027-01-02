import type { Collection, Resource } from '../types.ts'
import { initialScope } from './scope.ts'

export function edition(collection: Collection, included: Resource[]): Collection {
  return {
    id: 'reader',
    name: collection.name,
    sample: collection.sample,
    resources: included.map(({ links: _links, ...resource }) => resource),
    scope: initialScope(),
    chats: [],
    feeds: [],
  }
}

export function createReader(template: string, copy: Collection) {
  // The JS bundle itself can include copies of the marker. The real body comes last.
  const end = template.lastIndexOf('<body>')
  if (end < 0) throw new Error('Reader template missing.')
  const payload = JSON.stringify(copy).replaceAll('<', '\\u003c')
  return (
    template.slice(0, end) +
    '<body><script type="application/json" id="edition">' +
    payload +
    '</script><div id="root"></div></body></html>'
  )
}

async function readerTemplate() {
  if (import.meta.env.DEV) {
    const response = await fetch('/api/template')
    if (!response.ok) throw new Error('Build the app with npm run build before sharing.')
    return response.text()
  }

  // Copy only the bundled assets, never the rendered page or browser storage.
  const script = document.querySelector('head > script[type=module]:not([src])')
  const style = document.querySelector('head > style')
  if (!script || !style) throw new Error('Could not locate the reader assets.')
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Topical</title>' +
    script.outerHTML +
    style.outerHTML +
    '</head><body>'
  )
}

export async function download(copy: Collection) {
  const html = createReader(await readerTemplate(), copy)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
  link.download = copy.name.replace(/[^\p{L}\p{N}-]+/gu, '-') + '.html'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30_000)
}
