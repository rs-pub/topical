// Use the built review UI, in-memory pages and a stub for extension-only Chrome calls.
// This checks page extraction and the handoff without a Reddit account or a real Chrome install.
import assert from 'node:assert/strict'
import { resolve, extname } from 'node:path'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { readPage } from '../extension/readPage.ts'
import { readText } from '../src/sources/index.ts'

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const thread = `<title>Care guide</title>
    <shreddit-post id="t3_123" post-title="Quick guide" author="alice" subreddit-prefixed-name="r/herbs"
      permalink="/r/herbs/comments/123/guide/?share=secret">
      <div slot="text-body">Pick herbs in the morning. <a href="/r/test/comments/2/guide/?key=private">Details</a></div>
    </shreddit-post>
    <shreddit-comment thingid="t1_abc" author="bob" permalink="/r/herbs/comments/123/guide/abc/">
      <div slot="comment">Use a basket.</div>
      <shreddit-comment thingid="t1_def" author="alice" permalink="/r/herbs/comments/123/guide/def/">
        <div slot="comment">Try glass jars for storage.</div>
      </shreddit-comment>
    </shreddit-comment>
    <shreddit-comment hidden thingid="t1_bad"><div slot="comment">Hidden text</div></shreddit-comment>
    <textarea>Private draft</textarea>`
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.hostname === 'www.reddit.com') return route.fulfill({ contentType: 'text/html', body: thread })
    if (url.hostname === 'example.org')
      return route.fulfill({
        contentType: 'text/html',
        body: '<article>Open at noon.<div hidden>Hidden text</div></article><div>by Jane</div>',
      })
    if (url.hostname === 'review.test') {
      const path = resolve('extension/dist', '.' + url.pathname)
      assert.ok(path.startsWith(resolve('extension/dist') + '/'))
      const mime: Record<string, string> = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.woff2': 'font/woff2',
      }
      return route.fulfill({ path, contentType: mime[extname(path)] })
    }
    if (url.origin === 'http://127.0.0.1:3000' && url.pathname === '/')
      return route.fulfill({ path: 'dist/index.html', contentType: 'text/html' })
    if (url.pathname === '/api/status') return route.fulfill({ json: { available: false } })
    return route.abort()
  })
  await page.goto('https://example.org/article?token=private')
  const article = await page.evaluate(readPage)
  assert.ok('items' in article)
  assert.equal(article.items[0].text, 'Open at noon.')
  assert.equal(article.items[0].url, 'https://example.org/article')
  await page.evaluate(() => window.getSelection()?.selectAllChildren(document.body.lastElementChild!))
  const selection = await page.evaluate(readPage)
  assert.ok('items' in selection)
  assert.equal(selection.items[0].text, 'by Jane')

  await page.goto('https://www.reddit.com/r/herbs/comments/123/guide/')
  const result = await page.evaluate(readPage)
  assert.ok('items' in result)
  assert.equal(result.items.length, 3)
  assert.deepEqual(result.items[0].links, ['https://www.reddit.com/r/test/comments/2/guide/'])
  assert.equal(result.items[1].text, 'Use a basket.')
  assert.doesNotMatch(JSON.stringify(result), /Hidden text|Private draft|secret/)

  // Pass the DOM result into the review bundle, then relay its outgoing message.
  const extensionId = 'a'.repeat(32)
  await page.addInitScript(
    ({ result, extensionId }) => {
      if (location.hostname === 'review.test') {
        chrome.runtime = {
          id: extensionId,
          sendMessage: async () => result,
          onMessageExternal: {
            addListener: (cb: unknown) => Reflect.set(window, 'receive', cb),
            removeListener: () => {},
          },
        } as unknown as typeof chrome.runtime
        chrome.tabs = {
          create: async ({ url }: { url: string }) => {
            const key = url.split('.').at(-1)
            const reply = Reflect.get(window, 'receive')
            const sender = { url, origin: new URL(url).origin, frameId: 0 }
            const fail = () => {
              throw new Error('Invalid handoff was accepted')
            }
            reply('wrong-key', sender, fail)
            reply(key, { ...sender, origin: 'https://example.com' }, fail)
            reply(key, sender, (data: unknown) => Reflect.set(window, 'sent', { data, url }))
          },
        } as unknown as typeof chrome.tabs
      }
    },
    { result, extensionId },
  )
  await page.goto('https://review.test/index.html#review')
  await page.getByText('Links to https://www.reddit.com/r/test/comments/2/guide/').waitFor()
  await page.locator('select').selectOption('alice')
  const awaiting = page.waitForEvent('download')
  await page.getByText('Save JSON').click()
  const json = await readFile(await (await awaiting).path(), 'utf8')
  assert.deepEqual(
    readText(json).map((item) => item.author),
    ['alice', 'alice'],
  )
  await page.getByText('Open in Topical').click()
  const { data, url } = await page.evaluate(() => Reflect.get(window, 'sent'))
  assert.deepEqual(data, JSON.parse(json))
  assert.doesNotMatch(url, /alice|guide|herb/)
  await page.addInitScript(
    ({ data, extensionId, url }) => {
      chrome.runtime = {
        sendMessage: (id: string, key: string, respond: (value: unknown) => void) =>
          respond(id === extensionId && url.endsWith(key) ? data : null),
      } as unknown as typeof chrome.runtime
    },
    { data, extensionId, url },
  )
  await page.goto(url)
  await page.getByText('Review scope').click()
  await page.getByText('Explore 1 link found').waitFor()
  await page.getByText('Apply & chat').click()
  assert.equal(await page.locator('.source-row').count(), 2)
  assert.equal(page.url(), 'http://127.0.0.1:3000/')
  await page.locator('.composer textarea').fill('What jars for storage?')
  await page.locator('.composer textarea').press('Enter')
  await page.locator('.citation').first().click()
  assert.match(await page.locator('mark').innerText(), /glass jars/)
  assert.deepEqual(errors, [])
  console.log(
    'Rendered page, selection, Reddit thread, review, JSON, simulated Chrome handoff and citation passed.',
  )
} finally {
  await browser.close()
}
