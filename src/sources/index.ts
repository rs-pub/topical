import type { Resource } from '../types.ts'
import { accountArchive, accountCSV, isAccountCSV } from './account.ts'
import { notes } from './notes.ts'
import { readReddit } from './reddit.ts'
import { readCapture } from './capture.ts'
import { readEdition } from './reader.ts'

export { readReddit }

const maxBytes = 64 * 1024 * 1024

function unique(resources: Resource[]) {
  if (!resources.length) throw new Error('No readable posts, comments or notes found.')
  const byId = new Map<string, Resource>()
  for (const resource of resources) byId.set(resource.id, resource)
  return [...byId.values()]
}

function parseJSON(text: string): Resource[] {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Cannot read this JSON. Try saving the full Reddit listing or thread.')
  }
  return data?.format === 'topical-capture-v1' ? readCapture(data) : readReddit(data)
}

export function readText(text: string, title?: string): Resource[] {
  const input = text.trim()
  if (isAccountCSV(input)) return unique(accountCSV(input))
  if (/^(?:\[\s*)?\{\s*"/.test(input)) return unique(parseJSON(input))
  return unique(notes(input, title))
}

export async function readFiles(files: File[]): Promise<Resource[]> {
  if (files.reduce((n, file) => n + file.size, 0) > maxBytes) {
    throw new Error('Select up to 64 MB of files per import.')
  }

  let remaining = maxBytes
  const resources: Resource[] = []
  for (const file of files) {
    const extension = file.name.split('.').pop()?.toLowerCase()
    try {
      if (extension === 'zip') {
        const archive = accountArchive(new Uint8Array(await file.arrayBuffer()), remaining)
        remaining = archive.remaining
        for (const resource of archive.resources) resources.push(resource)
        continue
      }
      remaining -= file.size
      if (remaining < 0) throw new Error('Too much uncompressed data. Try importing fewer files.')
      const input = await file.text()
      let batch
      if (extension === 'csv') batch = accountCSV(input)
      else if (extension === 'html') batch = readEdition(input)
      else if (extension === 'json') batch = parseJSON(input)
      else if (extension === 'txt' || extension === 'md' || extension === 'markdown') {
        batch = notes(input, file.name.replace(/\.[^.]+$/, ''))
      } else throw new Error('Choose a Reddit ZIP, CSV, JSON, text or Markdown file.')
      for (const resource of batch) resources.push(resource)
    } catch (error) {
      throw new Error(file.name + ' — ' + (error instanceof Error ? error.message : 'Could not read file.'))
    }
  }
  return unique(resources)
}
