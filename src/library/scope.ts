import type { Facet, Resource, Scope, Selection } from '../types.ts'

export const labels = {
  author: 'Authors',
  subreddit: 'Subreddits',
  kind: 'Types',
  domain: 'Domains',
  folder: 'Folders',
  source: 'Sources',
}
export const facets = Object.keys(labels) as Facet[]

export function initialScope(): Scope {
  const all = (): Selection => ({ mode: 'except', only: [], except: [] })
  return { author: all(), subreddit: all(), kind: all(), source: all(), domain: all(), folder: all() }
}

export function value(resource: Resource, facet: Facet): string {
  if (facet === 'source') return resource.id
  if (facet === 'domain' || facet === 'folder') {
    const address = resource.url && URL.parse(resource.url)
    if (!address) return ''
    if (facet === 'domain') return address.hostname
    if (resource.kind !== 'note') return ''
    const first = address.pathname.split('/')[1]
    return (
      address.hostname + (first && address.pathname.includes('/' + first + '/') ? '/' + first + '/' : '/')
    )
  }
  return resource[facet]?.toLowerCase() ?? ''
}

export function display(facet: Facet, name: string) {
  if (facet === 'domain') return name || 'No domain'
  if (facet === 'folder') return name || 'No web folder'
  if (facet === 'source') return name
  if (!name) return facet === 'author' ? 'Unattributed' : 'No subreddit'
  if (facet === 'author') return 'u/' + name
  if (facet === 'subreddit') return 'r/' + name
  return name.charAt(0).toUpperCase() + name.slice(1)
}

export function toggleSelection(rule: Selection, name: string): Selection {
  const selected = rule[rule.mode]
  const next = selected.includes(name) ? selected.filter((item) => item !== name) : [...selected, name]
  return { ...rule, [rule.mode]: next }
}

export function choices(resources: Resource[], facet: Facet, rule: Selection) {
  const counts = new Map<string, number>()
  for (const resource of resources) {
    const key = value(resource, facet)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  for (const key of [...rule.only, ...rule.except]) {
    if (!counts.has(key)) counts.set(key, 0)
  }
  if (facet === 'source') return [...counts]
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

// Precompute membership once per change, even on large author lists.
export function evaluate(scope: Scope) {
  const checks = facets
    .filter((key) => scope[key].mode === 'only' || scope[key].except.length)
    .map((facet) => {
      const { mode, only, except } = scope[facet]
      const selected = new Set(mode === 'only' ? only : except)
      return {
        facet,
        allows: (resource: Resource) => selected.has(value(resource, facet)) === (mode === 'only'),
      }
    })
  function enoughWords(resource: Resource) {
    return !scope.minWords || (resource.text.match(/\S+/g)?.length ?? 0) >= scope.minWords
  }
  return {
    includes: (resource: Resource) =>
      enoughWords(resource) && checks.every((check) => check.allows(resource)),
    excludedBy: (resource: Resource) => [
      ...checks.filter((check) => !check.allows(resource)).map((check) => check.facet),
      ...(enoughWords(resource) ? [] : ['length' as const]),
    ],
  }
}

export function relevantFacets(resources: Resource[], scope: Scope) {
  return facets.filter((key) => {
    const rule = scope[key]
    if (rule.mode === 'only' || rule.only.length || rule.except.length) return true
    if (key === 'kind' || key === 'source') return true
    return resources.some((item) => value(item, key) !== '')
  })
}

export function sourceNames(resources: Resource[]) {
  return new Map(
    resources.map((item, i) => {
      const by = item.author ? 'u/' + item.author + ' · ' : ''
      const name = item.kind === 'comment' ? item.text.slice(0, 100) : item.title
      return [item.id, i + 1 + '. ' + by + name]
    }),
  )
}
