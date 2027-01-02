import type { Resource } from '../types.ts'

// Two 32-bit rolling hashes give stable local IDs for repeat imports without storing an extra copy of the text.
export function noteId(title: string, text: string): string {
  let a = 5381
  let b = 2166136261
  for (const char of title + '\n' + text) {
    const code = char.codePointAt(0)!
    a = Math.imul(a, 33) ^ code
    b = Math.imul(b ^ code, 16777619)
  }
  return `note:${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`
}

export function notes(input: string, title?: string): Resource[] {
  const results: Resource[] = []
  const headings: string[] = []
  let lines: string[] = []
  let fence = ''

  function flush() {
    const text = lines.join('\n').trim()
    lines = []
    if (!text) return
    const firstLine = text.split('\n', 1)[0]
    const name =
      headings.filter(Boolean).join(' › ') ||
      title?.trim() ||
      (firstLine.length > 80 ? firstLine.slice(0, 79) + '…' : firstLine)
    results.push({ id: noteId(name, text), kind: 'note', title: name, text })
  }

  for (const line of input.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1]
    if (marker && !fence) fence = marker
    else if (marker?.startsWith(fence) && line.trim() === marker) fence = ''

    const heading = !fence && line.match(/^ {0,3}(#{1,6})\s+(.+)/)
    if (heading) {
      flush()
      headings.length = heading[1].length - 1
      headings.push(heading[2].trim())
    } else {
      lines.push(line)
    }
  }
  flush()
  if (!results.length && input.trim()) {
    lines = [input]
    flush()
  }
  return results
}
