import { fetchReddit } from '../library/api.ts'
import { noteId, notes } from './notes.ts'
import { destination } from './links.ts'
import type { Resource } from '../types.ts'

const maxBytes = 3 * 1024 * 1024
const fallback = 'Try Topical Capture on the open page, or paste its text.'

export function webAddress(input: string): URL | undefined {
  const text = input.trim()
  if (/^(?:\/?(?:user|u|r)\/)?[\w-]{1,32}\/?$/i.test(text)) return
  const page = URL.parse(text.includes('://') ? text : 'https://' + text)
  if (!page || page.username || page.password || !page.hostname.includes('.')) {
    throw new Error('Enter a public HTTPS link, Reddit username or r/community.')
  }
  if (/(^|\.)reddit\.com$|^redd\.it$/i.test(page.hostname) && /^https?:$/.test(page.protocol)) return
  if (page.protocol !== 'https:') throw new Error('Web pages must use HTTPS.')
  page.hash = ''
  return page
}

function htmlText(input: string, base: string) {
  // A detached template keeps fetched markup inert. Extract only text and suggested destinations.
  const template = document.createElement('template')
  template.innerHTML = input
  const doc = template.content
  const name = doc.querySelector('title')?.textContent?.trim()
  doc
    .querySelectorAll(
      'title,script,style,noscript,nav,footer,aside,form,button,iframe,svg,[hidden],[aria-hidden=true]',
    )
    .forEach((node) => node.remove())
  const root = doc.querySelector('article') ?? doc.querySelector('main,[role=main]') ?? doc
  const links = new Set<string>()
  for (const anchor of root.querySelectorAll('a[href]')) {
    const link = destination(anchor.getAttribute('href'), base)
    if (link) links.add(link)
  }
  root.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((node) => {
    node.replaceWith('\n\n' + '#'.repeat(Number(node.tagName[1])) + ' ' + node.textContent?.trim() + '\n')
  })
  root.querySelectorAll('p,div,br,li,tr,section,blockquote,pre').forEach((node) => node.after('\n\n'))
  return { name, links: [...links], text: root.textContent?.trim() ?? '' }
}

async function readPage(page: URL, signal?: AbortSignal) {
  const response = await fetch(page, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
  })
  if (!response.ok || !response.body)
    throw new Error('Page returned HTTP ' + response.status + '. ' + fallback)
  const type = response.headers.get('content-type')?.split(';')[0].trim()
  if (!type || !['text/html', 'text/plain', 'text/markdown'].includes(type)) {
    await response.body.cancel()
    throw new Error('Use an HTML, Markdown or plain text page.')
  }
  const reader = response.body.getReader()
  let size = 0
  const decoder = new TextDecoder()
  let input = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > maxBytes) {
      await reader.cancel()
      throw new Error('Page exceeds 3 MiB. Capture a smaller selection instead.')
    }
    input += decoder.decode(value, { stream: true })
  }
  input += decoder.decode()
  const { name, text, links } =
    type === 'text/html' ? htmlText(input, response.url) : { name: '', text: input, links: [] }
  if (!text.trim()) throw new Error('No readable text found. ' + fallback)
  const title = name || page.hostname + page.pathname
  const source = new URL(response.url)
  const url = source.origin + source.pathname
  // A new section ahead of a named section must not change its scope.
  const seen = new Map<string, number>()
  const resources = notes(text, title).map((item): Resource => {
    const occurrence = seen.get(item.title) ?? 0
    seen.set(item.title, occurrence + 1)
    return { ...item, url, id: noteId(page.href, item.title + '\n' + occurrence) }
  })
  return { resources, title, source: page.href, links }
}

export async function discover(input: string, signal?: AbortSignal) {
  const page = webAddress(input)
  if (!page) {
    if (location.protocol === 'file:')
      throw new Error('Run Topical locally for Reddit links or import a capture or account export.')
    const result = await fetchReddit(
      input.includes('://') || !input.includes('.') ? input : 'https://' + input,
      signal,
    )
    const path = new URL(result.source).pathname
    const title = path.startsWith('/comments/')
      ? result.resources[0].title
      : path.slice(1).replace(/^user\//, 'u/')
    return { ...result, links: undefined, title }
  }
  try {
    return await readPage(page, signal)
  } catch (error) {
    if (error instanceof TypeError || error instanceof DOMException)
      throw new Error(
        'Your browser couldn’t read this page. The site may restrict cross-site access. ' + fallback,
      )
    throw error
  }
}
