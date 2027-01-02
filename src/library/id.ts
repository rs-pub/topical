// Local keys only. randomUUID is missing on some offline pages.
export function newId() {
  return crypto.getRandomValues(new Uint32Array(4)).join('-')
}
