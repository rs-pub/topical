import { newId } from './id.ts'
import { sample } from '../sample.ts'
import type { Collection, Resource } from '../types.ts'
import { initialScope } from './scope.ts'

export function makeCollection(name: string): Collection {
  return { id: newId(), name, scope: initialScope(), chats: [], resources: [], feeds: [] }
}

export function example(): Collection {
  return { ...makeCollection('Balcony herb garden'), sample: true, resources: sample }
}

export function merge(
  collection: Collection,
  incoming: Resource[],
  source?: string,
  links?: string[],
): Collection {
  const ids = incoming.map((item) => item.id)
  const feeds = collection.feeds.filter((feed) => feed.source !== source)
  const retained = new Set(feeds.flatMap((feed) => feed.ids))
  const replaced = new Set(collection.feeds.find((feed) => feed.source === source)?.ids)
  const resources = new Map<string, Resource>()
  for (const item of collection.resources) {
    if (!replaced.has(item.id) || retained.has(item.id)) resources.set(item.id, item)
  }
  for (const item of incoming) resources.set(item.id, item)
  if (source) feeds.push({ source, ids, links })
  return { ...collection, feeds, resources: [...resources.values()] }
}
