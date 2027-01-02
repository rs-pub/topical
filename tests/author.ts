// Exercise the built app with deterministic websites and inspect the exact
// passages sent to inference. The regular smoke test covers the real CPU model.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { readEdition } from '../src/sources/reader.ts'

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(6_000)
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  const site = 'http://127.0.0.1:3000/'
  const address = 'https://guide.test/herbs/intro?view=original'
  const related = 'https://help.guide.test/care/drying'
  const headers = { 'Access-Control-Allow-Origin': '*' }
  const visits: string[] = []
  const inputs: string[] = []
  let updated = false
  await page.route('**/*', async (route) => {
    const req = route.request()
    const url = req.url()
    if (url === site) return route.fulfill({ path: 'dist/index.html', contentType: 'text/html' })
    if (url === site + 'api/status') return route.fulfill({ json: { available: true } })
    if (url === site + 'api/reddit') {
      assert.equal(req.postDataJSON().source, 'r/herbs')
      const resources = ['alicia', 'bo'].map((author, i) => ({
        id: 'reddit:t3_' + i,
        kind: 'post',
        title: 'How to prune ' + i,
        author,
        subreddit: 'herbs',
        text: 'Pruning advice by ' + author,
      }))
      return route.fulfill({ json: { source: 'https://www.reddit.com/r/herbs', resources } })
    }
    if (url === site + 'api/answer') {
      inputs.push(req.postData()!)
      return route.fulfill({ json: { text: 'Check the pruning guide [1].' } })
    }
    visits.push(url)
    if (url === address) {
      assert.equal(req.headers().referer, undefined)
      assert.equal(req.headers().cookie, undefined)
      return route.fulfill({
        headers,
        contentType: 'text/html',
        body: `
        <title>Field guide</title>
        <article>
          <script>throw Error('Untrusted!')</script>
          <img src="https://other.test/image">
          <p hidden>Hidden details</p>
          <h1>Pruning</h1><p>Pruning encourages branching. Cut above a pair of leaves.</p>
          <a href="${related}?private=hidden">Drying guide</a>
          ${updated ? '<h2>More ideas</h2><p>Keep your shears clean.</p>' : ''}
          <h2>Travel</h2><p>Pruning before a trip uses EXCLUDED_123${updated ? '_edited' : ''}.</p>
        </article>`,
      })
    }
    if (url === related)
      return route.fulfill({
        headers,
        contentType: 'text/markdown',
        body: '# Drying\nPruning tip HIDDEN_DOMAIN.\n',
      })
    return route.abort()
  })
  const button = (name: string) => page.getByRole('button', { name, exact: true }).first()
  const click = (name: string) => button(name).click()
  const link = page.getByLabel('Web link or Reddit username')
  const count = page.locator('.scope-count')
  const ask = async () => {
    const box = page.locator('.composer textarea')
    await box.fill('Any tips on pruning?')
    await box.press('Enter')
    await page.locator('.citation').last().waitFor()
  }
  const saved = () =>
    page.evaluate(async () => {
      const request = indexedDB.open('topical')
      return new Promise<string>((resolve) => {
        request.onsuccess = () => {
          const current = request.result.transaction('workspace').objectStore('workspace').get('current')
          current.onsuccess = () => resolve(JSON.stringify(current.result) ?? '')
        }
      })
    })

  await page.goto(site)
  await link.fill('r/herbs')
  await click('Review scope')
  assert.equal(await page.getByLabel('Collection name').inputValue(), 'r/herbs')
  await page.getByRole('radio').first().check()
  await page
    .locator('.rule.active')
    .getByLabel(/alicia/)
    .check()
  await page.locator('.source-row.excluded').click()
  await page.getByText(/Excluded by Authors/).waitFor()
  assert.equal(await button('Include this source').count(), 0)
  await click('Close')
  await page.locator('.source-row').first().click()
  await click('Exclude this source')
  assert.equal(await count.innerText(), '0 of 2 included')
  await page.locator('.source-row').first().click()
  await click('Include this source')
  assert.equal(await count.innerText(), '1 of 2 included')
  await click('Cancel')
  await link.fill('https://blocked.test/no')
  await click('Review scope')
  assert.match(await page.getByRole('alert').innerText(), /Capture/)
  await link.fill(address)
  await click('Review scope')
  await page.locator('.review').waitFor()
  assert.equal(await saved(), '')
  assert.equal(await count.innerText(), '2 of 2 included')
  await page.getByRole('radio').first().check()
  assert.equal(await button('Apply & chat').isDisabled(), true)
  await page.getByRole('radio').last().check()
  await page
    .locator('.rule.active')
    .getByLabel(/Travel/)
    .check()
  await click('Explore 1 link found')
  await page.locator('.link-list button').first().click()
  assert.equal(await link.inputValue(), related)
  assert.deepEqual(visits, ['https://blocked.test/no', address])
  await click('Review scope')
  await page.locator('dialog').waitFor({ state: 'hidden' })
  assert.equal(await count.innerText(), '2 of 3 included')
  await click('Domains')
  await page
    .locator('.rule.active')
    .getByLabel(/help.guide.test/)
    .check()
  await click('Folders')
  assert.match(await page.locator('.rule.active').innerText(), /guide.test\/herbs\//)
  assert.equal(await count.innerText(), '1 of 3 included')
  await page.setViewportSize({ width: 390, height: 844 })
  await count.click()
  await click('Excluded 2')
  assert.equal(await page.locator('.source-row').count(), 2)
  await click('Close sources')
  await page.setViewportSize({ width: 1280, height: 800 })
  await click('Apply & chat')
  await button('Local AI').waitFor()
  await ask()
  assert.match(await saved(), /EXCLUDED_123/)
  await page.reload()
  await page.locator('.citation').first().waitFor()
  await click('Add')
  await click('Paste text')
  await page.locator('dialog textarea').fill('UNSAVED_456')
  await click('Review scope')
  await count.waitFor()
  await click('Cancel')
  await page.locator('.citation').first().waitFor()
  assert.doesNotMatch(await saved(), /UNSAVED_456/)

  updated = true
  await page.getByTitle('Refresh online sources').click()
  await page.getByText(/Refreshed Field guide/).waitFor()
  assert.equal(await page.locator('.source-row.excluded').count(), 2)
  await click('Included 2')
  assert.match(await page.locator('.sources-list').innerText(), /More ideas/)
  await click('New chat')
  await ask()
  assert.equal(inputs.length, 2)
  for (const input of inputs) {
    assert.match(input, /Cut above a pair of leaves/)
    assert.doesNotMatch(input, /EXCLUDED_123|HIDDEN_DOMAIN|Hidden details|Untrusted/)
  }
  await click('Share')
  const download = page.waitForEvent('download')
  await click('Download offline reader')
  const copy = readEdition(await readFile(await (await download).path(), 'utf8'))
  assert.equal(copy.length, 2)
  assert.doesNotMatch(JSON.stringify(copy), /EXCLUDED_123|HIDDEN_DOMAIN|view=original|private=hidden/)
  assert.deepEqual(visits, ['https://blocked.test/no', address, related, address, related])
  assert.deepEqual(errors, [])
  console.log(
    'Draft review, deliberate link discovery, mobile preview, cancellation, refresh, model inputs and export passed.',
  )
} finally {
  await browser.close()
}
