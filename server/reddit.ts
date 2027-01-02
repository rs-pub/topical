import * as http from 'node:http'
import { readReddit } from '../src/sources/reddit.ts'

http.setGlobalProxyFromEnv?.()

const origin = 'https://www.reddit.com'
const fallback =
  'Reddit didn’t return readable data. Try Topical Capture on the open page, import your account export or paste text.'
const invalid = 'Use a Reddit username, r/community, or a Reddit profile, post or comment URL.'

// Only build requests to fixed Reddit endpoints. Reject arbitrary URLs, redirects and query strings.
export function redditPath(input: string): string {
  const name = input.trim().match(/^(?:\/?(?:user|u)\/)?([\w-]{1,32})\/?$/i)
  if (name) return '/user/' + name[1]
  const community = input.trim().match(/^\/?r\/([\w-]{1,32})\/?$/i)
  if (community) return '/r/' + community[1]
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    throw new Error(invalid)
  }
  if (!/^https?:$/.test(url.protocol)) throw new Error(invalid)
  if (url.hostname === 'redd.it' && /^\/[a-z0-9]+\/?$/i.test(url.pathname)) {
    return '/comments/' + url.pathname.split('/')[1]
  }
  if (!/^(?:(?:www|old|new|m)\.)?reddit\.com$/i.test(url.hostname)) throw new Error(invalid)
  const user = url.pathname.match(/^\/(?:u|user)\/([\w-]{1,32})\/?$/i)
  if (user) return '/user/' + user[1]
  const subreddit = url.pathname.match(/^\/r\/([\w-]{1,32})\/?$/i)
  if (subreddit) return '/r/' + subreddit[1]
  const post = url.pathname.match(
    /^\/(?:r\/[\w-]+\/)?comments\/([a-z0-9]+)(?:\/[^/]+(?:\/([a-z0-9]+))?)?\/?$/i,
  )
  if (post) return '/comments/' + post[1] + (post[2] ? '/_/' + post[2] : '')
  const short = url.pathname.match(/^\/r\/[\w-]+\/s\/[\w-]+$/)
  if (short) return short[0]
  throw new Error(invalid)
}

export async function fetchReddit(input: string) {
  let path = redditPath(input)
  const options = {
    headers: { 'User-Agent': 'Topical/0.1 (local reader; github.com/rs-pub/topical)' },
    redirect: 'manual' as const,
    signal: AbortSignal.timeout(15_000),
  }
  if (path.startsWith('/r/') && path.includes('/s/')) {
    const response = await fetch(origin + path, options)
    const location = response.headers.get('location')
    await response.body?.cancel()
    if (!location) throw new Error('Could not expand the short link. Paste the full post URL instead.')
    path = redditPath(location)
    if (!path.startsWith('/comments/')) throw new Error(invalid)
  }

  const source = origin + path
  const url = source + (path.startsWith('/user/') ? '/overview' : '') + '.json?raw_json=1&limit=100'
  const response = await fetch(url, options)
  if (response.status === 429)
    throw new Error('Reddit is rate limiting requests. Try again later or use your export.')
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
    await response.body?.cancel()
    throw new Error(fallback)
  }
  const resources = readReddit(await response.json())
  if (!resources.length) throw new Error(fallback)
  return { source, resources }
}
