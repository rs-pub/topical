import test from 'node:test'
import assert from 'node:assert/strict'
import { destination, linkedPages } from '../links.ts'
import { webAddress } from '../online.ts'
import { readCapture } from '../capture.ts'
import { makeCollection } from '../../library/collections.ts'
import { edition } from '../../library/share.ts'

test('use the Reddit adapter for profiles and threads and anonymous HTTPS for web pages', () => {
  for (const input of [
    'u/author',
    'r/herbs',
    'some_user',
    'https://www.reddit.com/r/herbs/s/123',
    'redd.it/abc',
  ]) {
    assert.equal(webAddress(input), undefined)
  }
  assert.equal(webAddress('guide.example.org/intro#start')?.href, 'https://guide.example.org/intro')
  assert.equal(webAddress('https://reddit.com.example.org/docs')?.hostname, 'reddit.com.example.org')
  for (const input of [
    'https://me:private@example.org',
    'file:///etc/test',
    'http://example.org',
    'bad input',
  ]) {
    assert.throws(() => webAddress(input))
  }
})

test('link discovery deduplicates, keeps provenance and skips already loaded pages', () => {
  const resources = readCapture({
    format: 'topical-capture-v1',
    items: [
      {
        kind: 'post',
        id: 't3_ab',
        title: 'Starting guide',
        text: 'Try [this](/r/test/comments/abc/guide) or https://example.org/manual?secret=yes. Also https://example.org/loaded',
        url: 'https://www.reddit.com/comments/ab',
        links: [
          'https://example.org/manual#ref',
          'javascript:alert(1)',
          'https://help.example.org/how?secret=yes',
        ],
      },
    ],
  })
  assert.deepEqual(resources[0].links, ['https://example.org/manual', 'https://help.example.org/how'])
  const feeds = [{ source: 'https://example.org/loaded', ids: [], links: ['https://example.org/part2'] }]
  assert.deepEqual(linkedPages({ resources, feeds }), [
    { url: 'https://example.org/manual', from: 'Starting guide' },
    { url: 'https://example.org/part2', from: 'https://example.org/loaded' },
    { url: 'https://help.example.org/how', from: 'Starting guide' },
    { url: 'https://www.reddit.com/r/test/comments/abc/guide', from: 'Starting guide' },
  ])
  assert.doesNotMatch(JSON.stringify(edition(makeCollection('Shared'), resources)), /help.example.org/)
  assert.equal(destination('/guide?q=yes', 'https://www.example.com/abc'), 'https://www.example.com/guide')
  assert.equal(destination('#section', 'https://www.example.com/abc'), undefined)
  assert.equal(destination('https://me:pass@www.example.com/abc'), undefined)
})
