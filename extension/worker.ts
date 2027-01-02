import { readPage, type Result } from './readPage.ts'

// Single-use handoff to our own extension page. No page data in URLs or persistent storage.
const waiting = new Map<string, Result>()
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  const key = message?.ticket
  if (sender.url?.split('#')[0] !== chrome.runtime.getURL('index.html') || !waiting.has(key)) return
  respond(waiting.get(key))
  waiting.delete(key)
})

chrome.action.onClicked.addListener(async (tab) => {
  let result: Result = { error: 'Open a regular web page, highlight some text and try again.' }
  if (tab.id && /^https?:\/\//.test(tab.url ?? '')) {
    try {
      const [frame] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPage })
      if (frame?.result) result = frame.result
    } catch {
      result = {
        error: 'Chrome could not read this tab. Check page permissions or paste the text in Topical.',
      }
    }
  }
  const key = crypto.randomUUID()
  waiting.set(key, result)
  setTimeout(() => waiting.delete(key), 20_000)
  await chrome.tabs.create({ url: chrome.runtime.getURL('index.html#' + key) })
})
