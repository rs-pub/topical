import { test } from 'node:test'
import assert from 'node:assert/strict'
import { redditPath } from '../reddit.ts'

test('resolves only recognized Reddit inputs', () => {
  for (const source of ['author', 'u/author', '/u/author', 'https://reddit.com/user/author/']) {
    assert.equal(redditPath(source), '/user/author')
  }
  assert.equal(
    redditPath('https://www.reddit.com/r/balcony_herbs/comments/abc123/garden_guide/?share=xyz'),
    '/comments/abc123',
  )
  assert.equal(redditPath('https://old.reddit.com/comments/id/_/abc'), '/comments/id/_/abc')
  assert.equal(
    redditPath('https://www.reddit.com/r/balcony_herbs/s/DemoLink42'),
    '/r/balcony_herbs/s/DemoLink42',
  )
  assert.throws(() => redditPath('https://reddit.com.example.net/comments/id/'))
  assert.throws(() => redditPath('https://www.reddit.com/api/'))
})

test('subreddit names and links resolve to one community listing', () => {
  for (const source of ['r/herbs', '/r/herbs/', 'https://old.reddit.com/r/herbs/?sort=top']) {
    assert.equal(redditPath(source), '/r/herbs')
  }
  assert.throws(() => redditPath('r/herbs+another'))
  assert.throws(() => redditPath('https://www.reddit.com/r/herbs/wiki/home'))
})
