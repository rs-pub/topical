// Integration check against a running production build. No network access outside localhost.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { zipSync, strToU8 } from 'fflate'

const port = Number(process.env.PORT || 3000)
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(7_000)
  const click = (name: string) => page.getByRole('button', { name, exact: true }).first().click()
  const wait = (selector: string) => page.locator(selector).first().waitFor()
  const ask = async (question: string) => {
    await page.locator('.composer textarea').fill(question)
    await page.locator('.composer textarea').press('Enter')
    await page.locator('.citation').first().waitFor({ timeout: 60_000 })
  }

  const status = page.waitForResponse((response) => response.url().endsWith('/api/status'))
  await page.goto('http://127.0.0.1:' + port)
  await click('Try the sample guide')
  await wait('.review')
  await click('Apply & chat')
  if ((await (await status).json()).available) {
    await page.getByRole('button', { name: 'Local AI' }).waitFor()
    await click('How do I water basil?')
    await page.locator('.citation').first().waitFor({ timeout: 60_000 })
    assert.match(await page.locator('.answer-label').innerText(), /Local AI/)
    await click('Local AI')
    await page.locator('.popover button').last().click()
    console.log('Local CPU model returned a cited answer.')
  } else {
    await ask('How do I water basil?')
  }
  await page.locator('.citation').first().click()
  await wait('mark')
  await click('Close')
  await ask('How often should I do that?')
  await page.locator('.answer').nth(1).waitFor()
  assert.match(await page.locator('.answer').last().innerText(), /Check every morning/)
  await page.reload()
  await page.locator('.bubble').nth(1).waitFor()

  await click('New collection')
  await page.getByLabel('Collection name').fill('Plants')
  await click('Import files')
  const buffer = Buffer.from(
    zipSync({
      'posts.csv': strToU8('id,subreddit,title,body\na,gardening,Soil,Tulips like well drained soil.'),
      'comments.csv': strToU8('id,subreddit,body\nb,flowers,Periwinkles flower in spring.'),
      'messages.csv': strToU8('Private message'),
    }),
  )
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'plants.zip', mimeType: 'application/zip', buffer })
  await click('Review scope')
  await wait('.review')
  assert.equal(await page.locator('.composer').count(), 0)
  await click('Apply & chat')
  await wait('.welcome')
  assert.equal(await page.locator('.source-row').count(), 2)
  await ask('What soil do tulips like?')
  await click('Scope')
  await click('Subreddits')
  await page.locator('.rule.active input[type=checkbox]').first().check()
  await page.getByRole('radio').first().check()
  await page.getByRole('radio').last().check()
  assert.equal(await page.locator('.rule.active input[type=checkbox]').first().isChecked(), true)
  await click('Apply scope')
  await click('Share')
  const pending = page.waitForEvent('download')
  await click('Download offline reader')
  const file = await (await pending).path()
  const html = await readFile(file, 'utf8')
  assert.match(html, /well drained/)
  assert.doesNotMatch(html, /Periwinkles|What soil do tulips like|Private message/)

  await page.context().setOffline(true)
  await page.goto('about:blank')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.setContent(html)
  await ask('What soil do tulips like?')
  assert.match(await page.locator('.answer').innerText(), /well drained/)
  await page.locator('.citation').first().click()
  await wait('mark')
  assert.deepEqual(errors, [])
  console.log('Citations, follow-ups, persistence, ZIP, scope, offline sharing and mobile reader passed.')
} finally {
  await browser.close()
}
