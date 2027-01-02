import { statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const directory = fileURLToPath(new URL('../../models/', import.meta.url))
export const filename = 'qwen2.5-1.5b-instruct-q4_k_m.gguf'
export const modelPath = directory + filename
export const fileSize = 1117320736

export function available(): boolean {
  return statSync(modelPath, { throwIfNoEntry: false })?.size === fileSize
}
