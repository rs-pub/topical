import type { IncomingMessage, ServerResponse } from 'node:http'
import { available, generate } from './model/index.ts'
import { fetchReddit } from './reddit.ts'

async function body(req: IncomingMessage) {
  let raw = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > 48_000) throw new Error()
  }
  return JSON.parse(raw)
}

export async function api(req: IncomingMessage, res: ServerResponse) {
  function send(data: unknown, status = 200) {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(data))
  }
  if (req.url === '/api/status') return send({ available: available() })
  if (
    req.method !== 'POST' ||
    req.headers['content-type'] !== 'application/json' ||
    (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
  ) {
    return send({ error: 'Expected a same-origin JSON request.' }, 403)
  }
  const data = await body(req).catch(() => null)
  if (!data) return send({ error: 'Invalid or oversized request.' }, 400)

  if (req.url === '/api/reddit' && typeof data.source === 'string') {
    try {
      return send(await fetchReddit(data.source))
    } catch (error) {
      const message =
        error instanceof Error && !(error instanceof TypeError || error instanceof DOMException)
          ? error.message
          : 'Reddit is unreachable. Import your export or paste text instead.'
      return send({ error: message }, 422)
    }
  }
  if (req.url === '/api/answer') {
    const { question, previous, passages } = data
    if (
      typeof question !== 'string' ||
      typeof previous !== 'string' ||
      !Array.isArray(passages) ||
      !passages.length ||
      passages.length > 5 ||
      passages.some((p) => typeof p !== 'string')
    ) {
      return send({ error: 'Invalid question or sources.' }, 400)
    }
    const controller = new AbortController()
    res.on('close', () => controller.abort())
    try {
      return send({ text: await generate(question, previous, passages, controller.signal) })
    } catch {
      return send({ error: 'Local AI unavailable. Showing source excerpts.' }, 503)
    }
  }
  send({ error: 'Unknown request.' }, 404)
}
