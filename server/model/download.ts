import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, rename, rm } from 'node:fs/promises'
import * as http from 'node:http'
import { pipeline } from 'node:stream/promises'
import { available, directory, filename, fileSize, modelPath } from './weights.ts'

const revision = '91cad51170dc346986eccefdc2dd33a9da36ead9'
const digest = '6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e'
const url = `https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/${revision}/${filename}`

async function download() {
  if (available()) {
    console.log('Local model already installed.')
    return
  }

  http.setGlobalProxyFromEnv?.()
  console.log('Downloading Qwen2.5 1.5B Instruct (1.12 GB) from Hugging Face…')
  const response = await fetch(url)
  if (!response.ok || !response.body) throw new Error(`Download failed (HTTP ${response.status})`)

  await mkdir(directory, { recursive: true })
  const temp = `${modelPath}.${process.pid}.part`
  const hash = createHash('sha256')
  let size = 0
  let next = 10
  try {
    await pipeline(
      response.body,
      async function* (chunks) {
        for await (const chunk of chunks) {
          hash.update(chunk)
          size += chunk.length
          if (size > fileSize) throw new Error('Unexpected model size')
          if (size >= (fileSize * next) / 100) {
            console.log(`${next}%`)
            next += 10
          }
          yield chunk
        }
      },
      createWriteStream(temp, { flags: 'wx' }),
    )

    if (size !== fileSize || hash.digest('hex') !== digest) throw new Error('Model verification failed')
    await rename(temp, modelPath)
    console.log('Local model installed. Reload Topical to start using it.')
  } finally {
    await rm(temp, { force: true })
  }
}

await download()
