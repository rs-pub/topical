import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { api } from './api.ts'

const app = readFileSync(new URL('../dist/index.html', import.meta.url))
const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 3000)
createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  if (req.url?.startsWith('/api/')) {
    api(req, res).catch(() => res.writeHead(500).end())
    return
  }
  if (req.url?.split('?')[0] === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
    res.end(app)
    return
  }
  res.writeHead(404).end()
}).listen(port, host, () => console.log(`Topical listening at http://${host}:${port}`))
