import { defineConfig } from 'vite'
import letters from './api/letters.js'

function setupLetters(server) {
  server.middlewares.use((req, res, next) => {
    if (req.url?.split('?')[0] === '/api/letters') return letters(req, res)
    next()
  })
}

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'christmas-letters',
      configureServer: setupLetters,
      configurePreviewServer: setupLetters,
    },
  ],
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key,p12,pfx,cer,der}',
        '.npmrc',
        '.yarnrc.yml',
        '**/.git/**',
        '**/.data/**',
        '**/letters.json',
        '**/letters.json.*.tmp',
      ],
    },
    watch: { ignored: ['**/.data/**', '**/letters.json', '**/letters.json.*.tmp'] },
  },
  build: { chunkSizeWarningLimit: 650 },
})
