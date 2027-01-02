import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { api } from './server/api.ts'

const packages = [
  'react',
  'react-dom',
  'scheduler',
  'fflate',
  'papaparse',
  'lucide-react',
  '@fontsource-variable/dm-sans',
  '@fontsource-variable/source-serif-4',
]
const notices = [
  'Topical\n' + readFileSync('LICENSE', 'utf8'),
  ...packages.map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8')),
]

export default defineConfig({
  define: { __NOTICES__: JSON.stringify(notices.join('\n\n')) },
  plugins: [
    react(),
    viteSingleFile(),
    {
      name: 'topical-local-api',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/api/template') {
            readFile('dist/index.html')
              .then((body) => res.end(body))
              .catch(() => res.writeHead(404).end())
          } else if (req.url?.startsWith('/api/')) api(req, res).catch(next)
          else next()
        })
      },
    },
  ],
})
