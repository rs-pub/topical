import { safePageLink } from './capture.ts'
import type { Resource } from '../types.ts'

// Treat shared readers as untrusted text. Never load the HTML into the DOM.
export function readEdition(html: string): Resource[] {
  const marker = '<script type="application/json" id="edition">'
  const start = html.lastIndexOf(marker)
  const end = html.indexOf('</script>', start + marker.length)
  try {
    if (start < 0 || end < 0) throw new Error()
    const copy = JSON.parse(html.slice(start + marker.length, end))
    if (copy.id !== 'reader' || !Array.isArray(copy.resources)) throw new Error()
    return copy.resources.map((row: Record<string, unknown>) => {
      const { id, title, kind, text, author, subreddit, date, url } = row
      if (
        typeof id !== 'string' ||
        !id ||
        typeof title !== 'string' ||
        typeof text !== 'string' ||
        (kind !== 'note' && kind !== 'comment' && kind !== 'post')
      )
        throw new Error()
      return {
        id,
        title,
        kind,
        text,
        author: typeof author === 'string' ? author : undefined,
        subreddit: typeof subreddit === 'string' ? subreddit : undefined,
        date: typeof date === 'string' ? date : undefined,
        url:
          kind === 'note'
            ? safePageLink(url)
            : typeof url === 'string' && /^https:\/\/(?:[\w-]+\.)*reddit\.com\//i.test(url)
              ? url
              : undefined,
      }
    })
  } catch {
    throw new Error('Select an HTML reader exported from Topical.')
  }
}
