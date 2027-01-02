import type { Answer, Resource } from '../types.ts'

async function post(path: string, data: object, signal?: AbortSignal) {
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal,
  })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Connect to the Topical server to use this feature.')
  }
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

export function fetchReddit(
  source: string,
  signal?: AbortSignal,
): Promise<{ source: string; resources: Resource[] }> {
  return post('reddit', { source }, signal)
}

export function askAI(
  question: string,
  previous: string,
  answer: Answer,
  signal: AbortSignal,
): Promise<{ text: string }> {
  const passages = answer.citations.map((item) => item.excerpt)
  return post('answer', { question, previous, passages }, signal)
}
