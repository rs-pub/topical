import type { Answer, Citation, Resource } from '../types.ts'
import { passages } from './passages.ts'
import { queryTerms, terms } from './terms.ts'

type Passage = Citation & { order: number }
type Posting = { passage: Passage; strength: number }
type Match = { passage: Passage; score: number; hits: string[] }
const schedule = /\b(before|after|daily|weekly|monthly|every|often|needed|times|once)\b/i

function indexTerms(title: string[], excerpt: string) {
  const weights = new Map<string, number>()
  for (const word of title) weights.set(word, 0.7)

  // Give the lead of a passage extra weight. Count each body term once.
  const body = terms(excerpt)
  for (const word of new Set(body)) weights.set(word, 1 + (weights.get(word) ?? 0))
  if (body.length) weights.set(body[0], weights.get(body[0])! + 0.65)
  return weights
}

function answer(passages: Passage[]): Answer {
  if (!passages.length) {
    return {
      text: 'I couldn’t find a passage about that in the selected sources. Try different wording or ask for an overview.',
      citations: [],
    }
  }

  // Preserve the reading order of excerpts from the same source.
  const groups = new Map<string, Passage[]>()
  for (const passage of passages) {
    const group = groups.get(passage.resourceId) ?? []
    group.push(passage)
    groups.set(passage.resourceId, group)
  }
  const citations = [...groups.values()]
    .flatMap((group) => group.sort((a, b) => a.order - b.order))
    .map(({ resourceId, excerpt }) => ({ resourceId, excerpt }))
  const text = citations.map(({ excerpt }, i) => `${excerpt} [${i + 1}]`).join('\n\n')
  return { text, citations }
}

export function createIndex(resources: Resource[]) {
  const index = new Map<string, Posting[]>()
  const openings: Passage[] = []
  const all: Passage[] = []
  const seen = new Set<string>()

  for (const resource of resources) {
    const title = terms([resource.title, resource.author, resource.subreddit].join(' '))
    let first = true
    for (const excerpt of passages(resource.text)) {
      const normalized = [resource.author, resource.subreddit, excerpt]
        .join('\n')
        .toLowerCase()
        .replace(/\s+/g, ' ')
      if (seen.has(normalized)) continue
      seen.add(normalized)
      const passage = { resourceId: resource.id, excerpt, order: all.length }
      all.push(passage)
      if (first) openings.push(passage)
      first = false

      for (const [word, strength] of indexTerms(title, excerpt)) {
        const list = index.get(word) ?? []
        list.push({ passage, strength })
        index.set(word, list)
      }
    }
  }

  function ask(question: string, previous = ''): Answer {
    const query = queryTerms(question.trim(), previous)
    const { authors, subreddits, words, context, timing, compare } = query

    // Explicit u/ and r/ names can only narrow the author's collection.
    const ids = new Set<string>()
    const restricted = authors.size || subreddits.size
    if (restricted) {
      for (const resource of resources) {
        if (authors.size && !authors.has(resource.author?.toLowerCase() ?? '')) continue
        if (subreddits.size && !subreddits.has(resource.subreddit?.toLowerCase() ?? '')) continue
        ids.add(resource.id)
      }
    }
    if (query.summary) {
      const options = openings.length > 1 ? openings : all
      const scoped = restricted ? options.filter((p) => ids.has(p.resourceId)) : options
      return answer(scoped.slice(0, 4))
    }

    const required = words.length ? words : timing ? context.slice(0, 1) : context
    if (!required.length) return answer([])

    function postings(word: string) {
      const entries = index.get(word) ?? []
      return restricted ? entries.filter(({ passage }) => ids.has(passage.resourceId)) : entries
    }
    const known = required.filter((word) => postings(word).length)
    // Longer questions often include background information in addition
    // to one or more concrete questions. Score just the terms we recognize.
    const needed = compare || required.length < 5 ? required.length : Math.ceil(required.length / 2)
    if (known.length < needed) return answer([])

    const matches = new Map<Passage, Match>()
    function score(word: string, primary: boolean) {
      const entries = postings(word)
      if (!entries.length) return
      const rarity = Math.log(1 + (all.length + 1) / (entries.length + 1))
      for (const { passage, strength } of entries) {
        if (!primary && !matches.has(passage)) continue
        const match = matches.get(passage) ?? { passage, score: 0, hits: [] }
        if (primary) match.hits.push(word)
        const weight = word === required[0] && !compare ? 1.5 : 1
        match.score += strength * rarity * weight * (primary ? 1 : 0.6)
        matches.set(passage, match)
      }
    }

    for (const word of known) score(word, true)
    if (words.length) {
      for (const word of context) score(word, false)
    }

    if (timing) {
      for (const match of matches.values()) {
        if (schedule.test(match.passage.excerpt)) match.score *= 2.5
      }
    }

    const minimum = compare || known.length <= 3 ? 1 : 2
    const ranked = [...matches.values()]
      .filter((item) => item.hits.length >= minimum)
      .sort((a, b) => b.score - a.score)
    if (!ranked.length) return answer([])

    // A comparison can be supported by separate resources. Don't omit
    // the less frequent subject just because the other has more matches.
    if (compare && ranked[0].hits.length < required.length) {
      const selected = new Set<Passage>()
      for (const word of required) {
        const entries = postings(word)
        const best = entries.reduce((a, b) => (a.strength > b.strength ? a : b))
        selected.add(best.passage)
        if (selected.size === 4) break
      }
      return answer([...selected])
    }

    // Multi-part questions deserve coverage across topics. Skip passages
    // that would only repeat matches we have already addressed.
    if (known.length >= 5 && !query.more) {
      const remaining = new Set(known)
      const selected: Passage[] = []
      for (const { hits, passage } of ranked) {
        if (!hits.some((word) => remaining.has(word))) continue
        for (const word of hits) remaining.delete(word)
        selected.push(passage)
        if (!remaining.size || selected.length === 4) break
      }
      return answer(selected)
    }

    const relevant = ranked.filter((item) => item.score >= ranked[0].score * 0.72)
    const shown = Math.min(relevant.length, 3)
    const selection = query.more && ranked.length > shown ? ranked.slice(shown) : relevant
    return answer(selection.slice(0, 3).map((item) => item.passage))
  }

  return { ask }
}
