import test from 'node:test'
import assert from 'node:assert/strict'
import { readReddit, readText, readFiles } from '../index.ts'

const listing = (...children: unknown[]) => ({ kind: 'Listing', data: { children } })
const post = {
  kind: 't3',
  data: {
    id: 'abcde',
    name: 't3_abcde',
    title: 'A guide',
    selftext: 'Post text',
    author: 'Alice',
    subreddit: 'Books',
    created_utc: 1,
    permalink: '/r/Books/comments/abcde/a_guide/',
  },
}
const comment = {
  kind: 't1',
  data: {
    id: 'reply',
    author: 'Bob',
    subreddit: 'r/Books',
    body: 'Reply text',
    link_id: 't3_abcde',
    permalink: 'https://reddit.com.example.org/unsafe',
  },
}

test('thread JSON keeps descendants of removed comments, skips more stubs and uses safe citations', async () => {
  const deleted = { kind: 't1', data: { id: 'del', body: '[deleted]', replies: listing(comment) } }
  const thread = [listing(post), listing(deleted, { kind: 'more', data: { id: 'more' } })]
  const resources = readReddit(thread)
  assert.deepEqual(
    resources.map((row) => row.text),
    ['Post text', 'Reply text'],
  )
  assert.equal(resources[0].date, '1970-01-01T00:00:01.000Z')
  assert.equal(resources[1].url, 'https://www.reddit.com/comments/abcde/_/reply/')
  assert.equal(resources[1].title, 'A guide')
  assert.equal(resources[1].subreddit, 'Books')
  const text = JSON.stringify(thread)
  assert.deepEqual(readText(text), resources)
  assert.deepEqual(await readFiles([new File([text], 'thread.json')]), resources)
})

test('listing JSON collapses duplicates and accepts title-only posts', () => {
  const second = { kind: 't3', data: { ...post.data, selftext: '', permalink: 'javascript:evil' } }
  const rows = readReddit(listing(post, second, comment))
  assert.equal(rows.length, 2)
  assert.equal(rows[0].text, 'A guide')
  assert.equal(rows[0].url, 'https://www.reddit.com/comments/abcde/')
  assert.deepEqual(readReddit(listing()), [])
  assert.throws(() => readReddit({ error: 403 }), /Reddit returned an error/)
})

test('pasted Markdown creates stable, titled sections and preserves code blocks', () => {
  const input = '# Guides\n## One\nTips\n## Two\n~~~\n# still code\n~~~'
  const rows = readText(input)
  assert.deepEqual(
    rows.map((row) => row.title),
    ['Guides › One', 'Guides › Two'],
  )
  assert.equal(rows[1].text, '~~~\n# still code\n~~~')
  assert.deepEqual(readText(input), rows)
  assert.equal(new Set(rows.map((row) => row.id)).size, 2)
  assert.equal(readText('Hello', 'Example')[0].title, 'Example')
})

test('loose notes, pasted blanks, broken JSON and unsupported files', async () => {
  const txt = new File(['First line\nSecond line'], 'example.txt')
  const md = new File(['# Title\nBody'], 'test.md')
  const results = await readFiles([txt, md, txt])
  assert.deepEqual(
    results.map((row) => row.title),
    ['example', 'Title'],
  )
  assert.throws(() => readText(' '), /No readable/)
  await assert.rejects(readFiles([new File(['bad'], 'sample.json')]), /Cannot read this JSON/)
  await assert.rejects(readFiles([new File(['bad'], 'sample.pdf')]), /Choose a Reddit ZIP/)
})
