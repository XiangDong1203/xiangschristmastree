import { defineConfig } from 'vite'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import letters from './api/letters.js'

function setupLetters(server) {
  const digest = resolve('.data/admin.sha256')
  if (!process.env.CHRISTMAS_ADMIN_SHA256 && existsSync(digest)) {
    process.env.CHRISTMAS_ADMIN_SHA256 = readFileSync(digest, 'utf8').trim()
  }
  server.middlewares.use((req, res, next) => {
    const path = req.url?.split('?')[0]
    if (path === '/api/letters') return letters(req, res)
    if (path === '/admin' || path === '/admin/') {
      res.writeHead(302, { Location: '/admin.html' })
      return res.end()
    }
    if (path === '/admin.html') {
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader('X-Frame-Options', 'DENY')
      res.setHeader('Content-Security-Policy', "frame-ancestors 'none'")
    }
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
