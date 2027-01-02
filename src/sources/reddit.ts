import type { Resource } from '../types.ts'

type Fields = Record<string, unknown>
type Kind = 'post' | 'comment'

function record(value: unknown): value is Fields {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function field(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function published(value: unknown): string | undefined {
  const date =
    typeof value === 'number'
      ? new Date(value * 1000)
      : new Date(field(value).replace(/^(\d{4}-\d\d-\d\d) ([\d:.]+)( UTC)?$/, '$1T$2Z'))
  return Number.isNaN(date.valueOf()) ? undefined : date.toISOString()
}

// CSVs and JSON use both full names (t1_abc) and bare IDs (abc).
function bareId(value: unknown): string {
  return (
    field(value)
      .match(/^(?:t[13]_)?([a-z0-9]+)$/i)?.[1]
      ?.toLowerCase() ?? ''
  )
}

function permalink(row: Fields, kind: Kind, id: string): string | undefined {
  const path = field(row.permalink)
  if (path) {
    try {
      const url = new URL(path, 'https://www.reddit.com')
      if (/^(?:[\w-]+\.)*reddit\.com$|^redd\.it$/i.test(url.hostname) && /^https?:$/.test(url.protocol)) {
        return 'https://' + url.hostname + url.pathname
      }
    } catch {
      // The stable Reddit IDs still provide a usable citation.
    }
  }
  if (kind === 'post') return 'https://www.reddit.com/comments/' + id + '/'
  const post = bareId(row.link_id) || bareId(row.link)
  if (post) return 'https://www.reddit.com/comments/' + post + '/_/' + id + '/'
}

function commentTitle(url: string | undefined, text: string): string {
  const slug = url?.match(/\/comments\/\w+\/([a-z0-9_]+)\//i)?.[1]
  if (slug && slug !== '_') return slug.replaceAll('_', ' ')
  const firstLine = text.split('\n', 1)[0] ?? ''
  return firstLine.length > 80 ? firstLine.slice(0, 79) + '…' : firstLine
}

// Whitelist public fields. In particular, never retain account-export IP or media metadata.
export function redditResource(row: Fields, kind: Kind, threadTitle = ''): Resource | undefined {
  const id = bareId(row.id) || bareId(row.name)
  const title = field(row.title)
  const text = field(row.selftext) || field(row.body) || (kind === 'post' ? title : '')
  if (!id || !text || /^\[(deleted|removed|removed by reddit)\]$/i.test(text)) return

  const url = permalink(row, kind, id)
  return {
    id: 'reddit:' + (kind === 'post' ? 't3_' : 't1_') + id,
    kind,
    title: (kind === 'post' ? title : field(row.link_title) || threadTitle) || commentTitle(url, text),
    text,
    author: field(row.author).replace(/^\/?u\//i, '') || undefined,
    subreddit: field(row.subreddit).replace(/^\/?r\//i, '') || undefined,
    date: published(row.created_utc ?? row.date),
    url,
  }
}

export function readReddit(data: unknown): Resource[] {
  const entries = new Map<string, Resource>()
  const titles = new Map<string, string>()
  const pending: unknown[] = [data]

  // Iterative traversal keeps deep reply chains safe. A removed parent can still have useful replies.
  while (pending.length) {
    const item = pending.pop()
    if (Array.isArray(item)) {
      for (let i = item.length - 1; i >= 0; i--) pending.push(item[i])
      continue
    }
    if (!record(item)) continue
    if (item.error)
      throw new Error('Reddit returned an error. Try importing your Reddit data export instead.')
    const row = record(item.data) ? item.data : item
    if (item.kind === 'Listing' || (!item.kind && Array.isArray(row.children))) {
      pending.push(row.children)
      continue
    }

    const tag = item.kind ?? (row.subreddit && field(row.name).split('_', 1)[0])
    if (tag !== 't1' && tag !== 't3') continue
    if (tag === 't1' && row.replies) pending.push(row.replies)
    const entry = redditResource(row, tag === 't3' ? 'post' : 'comment', titles.get(bareId(row.link_id)))
    if (!entry) continue
    if (entry.kind === 'post') titles.set(bareId(row.id), entry.title)
    entries.set(entry.id, entry)
  }
  return [...entries.values()]
}
