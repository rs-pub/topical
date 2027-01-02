import { unzipSync } from 'fflate'
import Papa from 'papaparse'
import type { Resource } from '../types.ts'
import { redditResource } from './reddit.ts'

const required = ['id', 'subreddit', 'body']

export function isAccountCSV(input: string): boolean {
  const line = input.slice(0, 4096).split(/\r?\n/, 1)[0]
  const header = line
    .toLowerCase()
    .replaceAll('"', '')
    .split(',')
    .map((name) => name.trim())
  return required.every((name) => header.includes(name))
}

export function accountCSV(input: string): Resource[] {
  if (!input.trim()) return []
  if (!isAccountCSV(input)) {
    throw new Error('Choose posts.csv or comments.csv from your Reddit data export.')
  }

  const resources: Resource[] = []
  Papa.parse<Record<string, string>>(input, {
    header: true,
    delimiter: ',',
    skipEmptyLines: 'greedy',
    transformHeader: (name) => name.toLowerCase().trim(),
    step({ data, errors, meta }) {
      if (errors.length || !required.every((name) => Object.hasOwn(data, name))) {
        throw new Error('A CSV row could not be read. Try the original files from your Reddit data export.')
      }
      const kind = meta.fields?.includes('title') ? 'post' : 'comment'
      data.author = data.author || data.username || 'Me'
      const resource = redditResource(data, kind)
      if (resource) resources.push(resource)
    },
  })
  return resources
}

export function accountArchive(bytes: Uint8Array, availableBytes: number) {
  // Filter before inflating. Reddit ZIPs also contain private messages and account details.
  let remaining = availableBytes
  let files
  try {
    files = unzipSync(bytes, {
      filter({ name, originalSize, size }) {
        if (!/^(?:[^/\\]+\/)*(posts|comments)\.csv$/i.test(name) || name.split('/').includes('..'))
          return false
        remaining -= Math.max(originalSize, size)
        if (remaining < 0) throw new Error()
        return true
      },
    })
  } catch {
    if (remaining < 0) throw new Error('Too much uncompressed data. Try importing one CSV at a time.')
    throw new Error('Cannot open this ZIP. Try extracting and importing posts.csv and comments.csv directly.')
  }

  const entries = Object.values(files)
  if (!entries.length) throw new Error('No posts.csv or comments.csv found in this ZIP.')
  return {
    resources: entries.flatMap((bytes) => accountCSV(new TextDecoder().decode(bytes))),
    remaining,
  }
}
