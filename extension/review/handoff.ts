import type { Capture } from '../../src/sources/capture.ts'

const origin = 'http://127.0.0.1:3000'

// Only release this selection once, to the specific local page opened by the user.
// The address contains a short-lived handle, never the captured content.
export function sendToTopical(capture: Capture) {
  const ticket = crypto.randomUUID()
  const address = origin + '/#capture=' + chrome.runtime.id + '.' + ticket
  return new Promise<void>((resolve, reject) => {
    function receive(key: unknown, sender: chrome.runtime.MessageSender, respond: (data: Capture) => void) {
      if (
        sender.origin !== origin ||
        sender.url?.split('#')[0] !== origin + '/' ||
        sender.frameId !== 0 ||
        key !== ticket
      )
        return
      respond(capture)
      cleanup()
      resolve()
    }
    function cleanup() {
      clearTimeout(timeout)
      chrome.runtime.onMessageExternal.removeListener(receive)
    }
    function unavailable() {
      cleanup()
      reject(
        new Error(
          'Start Topical with npm start on port 3000, or download the JSON file and import it later.',
        ),
      )
    }
    const timeout = setTimeout(unavailable, 12_000)
    chrome.runtime.onMessageExternal.addListener(receive)
    chrome.tabs.create({ url: address }).catch(unavailable)
  })
}

export function download(capture: Capture) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(capture)], { type: 'application/json' }))
  link.download = 'Topical capture.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30_000)
}
