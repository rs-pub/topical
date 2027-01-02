import assert from 'node:assert/strict'
import test from 'node:test'
import { example, makeCollection, merge } from '../collections.ts'
import { choices, evaluate, initialScope } from '../scope.ts'
import { createReader, edition } from '../share.ts'
import { readEdition } from '../../sources/reader.ts'
import { sample } from '../../sample.ts'

test('exactly one author list applies, including after new sources appear', () => {
  const scope = initialScope()
  const author = { ...scope.author, only: ['pottingbench'], except: ['pottingbench'] }
  const unseen = { ...sample[0], author: 'NewAuthor' }
  const allowed = evaluate({ ...scope, author: { ...author, mode: 'only' } })
  assert.ok(allowed.includes(sample[0]))
  assert.ok(!allowed.includes(unseen))
  const excluded = evaluate({ ...scope, author: { ...author, mode: 'except' } })
  assert.ok(!excluded.includes(sample[0]))
  assert.ok(excluded.includes(unseen))
  assert.ok(choices([unseen], 'author', author).some(([key, n]) => key === 'pottingbench' && !n))
})

test('filters intersect and explain all failed criteria', () => {
  const scope = initialScope()
  scope.subreddit.except = ['balcony_herbs']
  scope.kind.except = ['post']
  assert.deepEqual(evaluate(scope).excludedBy(sample[0]), ['subreddit', 'kind'])
  assert.ok(evaluate(scope).includes(sample.at(-1)!))
  scope.author.mode = 'only'
  assert.equal(sample.filter(evaluate(scope).includes).length, 0)
})

test('length cutoff can exclude short replies independently from author choices', () => {
  const scope = { ...initialScope(), minWords: 3 }
  const check = evaluate(scope)
  assert.deepEqual(check.excludedBy({ ...sample[0], text: 'Thanks!' }), ['length'])
  assert.equal(check.includes({ ...sample[0], text: 'Only three words.' }), true)
})

test('reimport replaces stable IDs without duplicating them', () => {
  const added = merge(makeCollection('Shared'), sample)
  const updated = merge(added, [{ ...sample[1], text: 'edited' }])
  assert.equal(added.resources.length, updated.resources.length)
  assert.equal(updated.resources[1].text, 'edited')
})

test('refresh replaces one listing while retaining entries from other feeds', () => {
  const first = merge(makeCollection('Reddit'), sample.slice(0, 3), 'abc')
  const second = merge(first, [sample[2], sample[4]], 'def')
  second.scope.author.except = ['pottingbench']
  const updated = merge(second, [sample[1]], 'abc')
  assert.deepEqual(new Set(updated.resources), new Set([sample[1], sample[2], sample[4]]))
  assert.deepEqual(updated.scope, second.scope)
})

test('standalone share excludes history, feeds, rules and excluded material and escapes markup', () => {
  const collection = example()
  collection.scope.author.except = ['private-rule']
  collection.chats = [{ id: 'private-chat', turns: [], updated: 42 }]
  collection.feeds = [{ source: 'private-feed', ids: [] }]
  const text = '</script><script>unexpected()</script>$&<body>'
  const copy = edition(collection, [{ ...sample[0], text }])
  const template = '<html><head><script>const str="<body>"</script></head><body>'
  const html = createReader(template, copy)
  assert.equal(readEdition(html)[0].text, text)
  assert.throws(() => readEdition(template))
  assert.ok(html.startsWith(template))
  assert.ok(!html.includes(sample[1].text))
  assert.doesNotMatch(html, /private-|<script>unexpected/)
  assert.equal(JSON.parse(html.split('id="edition">')[1].split('</script>')[0]).resources[0].text, text)
})

test('web domains are exact, folders are per host, unknown values and individual IDs are explicit', () => {
  const scope = initialScope()
  const note = { id: 'b', kind: 'note' as const, title: 'Guide', text: 'Hello' }
  const page = { ...note, url: 'https://docs.example.org/help/guide' }
  const other = { ...note, id: 'a', url: 'https://iam.example.org/help/guide' }
  const noLink = { ...note, id: 'c' }
  const resources = [page, other, noLink]
  scope.domain = { mode: 'only', only: ['docs.example.org'], except: ['docs.example.org'] }
  scope.folder.except = ['iam.example.org/help/']
  assert.deepEqual(resources.filter(evaluate(scope).includes), [page])
  assert.deepEqual(evaluate(scope).excludedBy(other), ['domain', 'folder'])
  assert.deepEqual(choices(resources, 'source', scope.source), [
    ['b', 1],
    ['a', 1],
    ['c', 1],
  ])
  scope.source.except = ['b']
  assert.deepEqual(evaluate(scope).excludedBy(page), ['source'])
  scope.domain.mode = 'except'
  assert.deepEqual(resources.filter(evaluate(scope).includes), [noLink])
  scope.folder.except.push('')
  assert.deepEqual(resources.filter(evaluate(scope).includes), [])
})
