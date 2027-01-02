import type { Collection } from '../types.ts'

// A suggested link is only a destination. Never send credentials or query
// strings from page markup, or issue a request while building the list.
export function destination(input: unknown, base?: string) {
  if (typeof input !== 'string' || !input.trim() || input.length > 2048 || input.trim().startsWith('#'))
    return
  const url = URL.parse(input, base)
  if (!url || url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.')) return
  return url.origin + url.pathname
}

export function linkedPages({ resources, feeds }: Pick<Collection, 'resources' | 'feeds'>) {
  const known = new Set([...resources.map((r) => r.url), ...feeds.map((f) => destination(f.source))])
  const found = new Map<string, string>()
  function add(url: string | undefined, from: string) {
    if (url && !known.has(url) && !found.has(url)) found.set(url, from)
  }
  for (const feed of feeds) {
    for (const url of feed.links ?? []) add(destination(url), destination(feed.source) ?? 'Web page')
  }
  for (const item of resources) {
    for (const url of item.links ?? []) add(destination(url), item.title)
    const base = item.kind === 'note' ? item.url : 'https://www.reddit.com'
    for (const [link] of item.text.matchAll(
      /https:\/\/[^\s<>"'\])]+|(?<=\()\/(?:r|comments)\/[^\s<>"'\])]+/gi,
    )) {
      add(destination(link.replace(/[.,!?]+$/, ''), base), item.title)
    }
  }
  return [...found].map(([url, from]) => ({ url, from })).sort((a, b) => a.url.localeCompare(b.url))
}
