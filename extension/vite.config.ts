import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'

const packages = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/dm-sans',
  '@fontsource-variable/source-serif-4',
]

export default defineConfig({
  root: 'extension',
  plugins: [
    react(),
    {
      name: 'extension-notices',
      generateBundle() {
        const notices = ['LICENSE', ...packages.map((name) => 'node_modules/' + name + '/LICENSE')]
        this.emitFile({
          type: 'asset',
          fileName: 'LICENSE.txt',
          source: notices.map((file) => readFileSync(file, 'utf8')).join('\n\n'),
        })
      },
    },
  ],
  build: {
    rollupOptions: {
      input: { review: resolve('extension/index.html'), worker: resolve('extension/worker.ts') },
      output: { entryFileNames: '[name].js' },
    },
  },
})
