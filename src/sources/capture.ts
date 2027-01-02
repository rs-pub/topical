import type { Resource } from '../types.ts'
import { destination } from './links.ts'
import { noteId } from './notes.ts'
import { redditResource } from './reddit.ts'

export type Capture = {
  format: 'topical-capture-v1'
  title: string
  items: (Omit<Resource, 'id'> & { id?: string })[]
}

export function safePageLink(input: unknown) {
  if (typeof input !== 'string') return
  try {
    const url = new URL(input)
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin + url.pathname
  } catch {
    return
  }
}

// Files and extension messages share one validator. Only public resource fields survive.
export function readCapture(data: unknown): Resource[] {
  const payload = data as Partial<Capture>
  if (payload?.format !== 'topical-capture-v1' || !Array.isArray(payload.items) || !payload.items.length)
    throw new Error('Expected a Topical capture.')
  const results = new Map<string, Resource>()
  for (const item of payload.items) {
    const { title, kind, text } = item
    if (typeof title !== 'string' || typeof text !== 'string' || !text.trim())
      throw new Error('Empty capture.')
    const url = safePageLink(item.url)
    const links = Array.isArray(item.links)
      ? item.links
          .slice(0, 100)
          .map((input) => destination(input))
          .filter((link) => link !== undefined)
      : undefined
    if (kind === 'note') {
      const id = noteId(title + '\n' + (url ?? ''), text)
      results.set(id, { id, kind, title, text, url, links })
    } else if ((kind === 'post' || kind === 'comment') && 'id' in item) {
      const row = redditResource(
        {
          id: item.id,
          title,
          body: text,
          link_title: title,
          author: item.author,
          subreddit: item.subreddit,
          permalink: url,
          date: item.date,
        },
        kind,
      )
      if (row) results.set(row.id, { ...row, links })
    }
  }
  if (!results.size) throw new Error('No usable sources in the capture.')
  return [...results.values()]
}
