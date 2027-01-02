import test from 'node:test'
import assert from 'node:assert/strict'
import { readText, readFiles } from '../index.ts'
import { readCapture } from '../capture.ts'
import { createReader, edition } from '../../library/share.ts'
import { makeCollection } from '../../library/collections.ts'
import { readEdition } from '../reader.ts'

test('Chrome capture and Reddit JSON use the same IDs and attributable links', async () => {
  const comment = {
    kind: 'comment',
    id: 't1_abc',
    title: 'How to plant',
    text: 'Start slowly.',
    author: 'u/alice',
    subreddit: 'r/balcony_herbs',
    url: 'https://reddit.com/r/balcony_herbs/comments/id/_/abc/?context=1#tracking',
  }
  const input = JSON.stringify({ format: 'topical-capture-v1', items: [comment, comment] })
  const resources = await readFiles([new File([input], 'Topical capture.json')])
  assert.deepEqual(resources, readText(input))
  assert.equal(resources.length, 1)
  assert.equal(resources[0].id, 'reddit:t1_abc')
  assert.equal(resources[0].author, 'alice')
  assert.equal(resources[0].subreddit, 'balcony_herbs')
  assert.equal(resources[0].url, 'https://reddit.com/r/balcony_herbs/comments/id/_/abc/')
})

test('generic page captures keep a safe source link across offline sharing', () => {
  const item = {
    kind: 'note',
    title: 'My recipes',
    text: 'Use three eggs.',
    extra: 'private',
    url: 'https://a:b@example.org/baking?token=secret#fragment',
  }
  const capture = { format: 'topical-capture-v1', items: [item] }
  const [resource] = readCapture(capture)
  assert.equal(resource.url, 'https://example.org/baking')
  const html = createReader('<html><body>', edition(makeCollection('Cooking'), [resource]))
  assert.doesNotMatch(html, /private|secret|fragment|a:b/)
  assert.equal(readEdition(html)[0].url, resource.url)
  assert.equal(
    readCapture({ ...capture, items: [{ ...item, url: 'javascript:alert(1)' }] })[0].url,
    undefined,
  )
  assert.throws(() => readCapture({ ...capture, items: [] }))
})
