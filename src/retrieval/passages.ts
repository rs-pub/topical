// Keep each citation a contiguous slice of its source. Prefer paragraphs,
// then sentence endings, and fall back to word boundaries for long blocks.
const limit = 380

function cut(block: string) {
  if (block.length <= limit) return block.length
  const sample = block.slice(0, limit)
  const endings = sample.matchAll(/[.!?]["'”)]?(?=\s)|\n/g)
  let end = 0
  for (const match of endings) end = match.index + match[0].length
  if (end > limit / 3) return end

  const lastSpace = sample.lastIndexOf(' ')
  if (lastSpace > limit / 3) return lastSpace
  return /[\ud800-\udbff]/.test(sample[limit - 1]) ? limit - 1 : limit
}

export function* passages(text: string) {
  for (const paragraph of text.split(/\r?\n\s*\r?\n/)) {
    const block = paragraph.trim()
    if (!block) continue
    let offset = 0
    while (offset < block.length) {
      const length = cut(block.slice(offset, offset + limit + 1))
      const excerpt = block.slice(offset, offset + length).trim()
      if (excerpt) yield excerpt
      offset += length
    }
  }
}
