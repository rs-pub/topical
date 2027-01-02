import test from 'node:test'
import assert from 'node:assert/strict'
import { strToU8, zipSync } from 'fflate'
import { readFiles, readText } from '../index.ts'
import { accountArchive } from '../account.ts'

const posts = [
  'id,permalink,date,ip,subreddit,gildings,title,url,body,media',
  'abc,/r/Art/comments/abc/drawing/,2010-02-13 12:30:00 UTC,192.0.2.1,Art,0,Drawing,,"Use a ""2B"" pencil,',
  'or charcoal.",',
].join('\r\n')
const comments = [
  'id,permalink,date,ip,subreddit,gildings,link,parent,body,media',
  't1_abc,/r/Art/comments/abc/drawing/abc/?context=2,,,r/Art,,t3_abc,t3_abc,Why?,',
  'def,,,,Art,,t3_abc,t1_abc,[removed],',
].join('\n')

function file(content: string | Uint8Array, name: string) {
  return new File([typeof content === 'string' ? content : Uint8Array.from(content)], name)
}

test('Reddit CSV handles UTF-8 BOM, multiline quotes, UTC and identical post/comment IDs', async () => {
  const resources = await readFiles([file('\uFEFF' + posts, 'posts.csv'), file(comments, 'comments.csv')])
  assert.deepEqual(
    resources.map((item) => item.kind),
    ['post', 'comment'],
  )
  assert.deepEqual(resources[0], {
    id: 'reddit:t3_abc',
    title: 'Drawing',
    kind: 'post',
    url: 'https://www.reddit.com/r/Art/comments/abc/drawing/',
    date: '2010-02-13T12:30:00.000Z',
    text: 'Use a "2B" pencil,\r\nor charcoal.',
    author: 'Me',
    subreddit: 'Art',
  })
  assert.equal(resources[1].subreddit, 'Art')
  assert.equal(resources[1].title, 'drawing')
  assert.equal(resources[1].url, 'https://www.reddit.com/r/Art/comments/abc/drawing/abc/')
  assert.deepEqual(readText(posts), [resources[0]])
})

test('ZIP import skips other files, including private messages and posts in parent paths', async () => {
  const archive = zipSync({
    'account/comments.csv': strToU8(comments),
    'posts.csv': strToU8(posts),
    'messages.csv': strToU8('private'),
    'saved_posts.csv': strToU8('invalid'),
    '../posts.csv': strToU8('invalid'),
  })
  const result = await readFiles([file(archive, 'account.zip'), file(posts, 'posts.csv')])
  assert.equal(result.length, 2)
  assert.doesNotMatch(JSON.stringify(result), /private|192\.0\.2\.1/)
  assert.throws(() => accountArchive(archive, comments.length + 1), /uncompressed/)
})

test('unrecognized and broken archives fail explicitly', async () => {
  const archive = zipSync({ 'messages.csv': strToU8('private') })
  await assert.rejects(readFiles([file(archive, 'account.zip')]), /No posts\.csv or comments\.csv/)
  await assert.rejects(readFiles([file('bad', 'invalid.zip')]), /Cannot open this ZIP/)
})

test('CSV validation rejects private reports, mismatched fields, empty posts and malformed rows', async () => {
  await assert.rejects(
    readFiles([file('id,subject,body\n1,private,secret', 'messages.csv')]),
    /Reddit data export/,
  )
  await assert.rejects(readFiles([file('id,subreddit,body\nab,Art', 'comments.csv')]), /CSV row/)
  await assert.rejects(
    readFiles([file('id,subreddit,body\nab,Art,[deleted]', 'comments.csv')]),
    /No readable/,
  )
  assert.throws(() => readText('id,subreddit,body\nab,Art,"never closes'), /CSV row/)
})

test('empty CSV alongside valid posts is allowed and updated IDs replace the original', async () => {
  const result = await readFiles([
    file('id,subreddit,body', 'comments.csv'),
    file(posts, 'posts.csv'),
    file('id,author,title,subreddit,body\nabc,u/artist,Updated,Art,new text', 'updated.csv'),
  ])
  assert.equal(result.length, 1)
  assert.equal(result[0].author, 'artist')
  assert.equal(result[0].text, 'new text')
})
