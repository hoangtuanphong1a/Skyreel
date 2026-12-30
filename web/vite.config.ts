/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createReadStream, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative, resolve, sep } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

const KHUON = resolve(import.meta.dirname, '../engine/styles/ban-do-3d')
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2' }

/** Đưa khuôn hình của engine ra /khuon/ban-do-3d/ để trình duyệt tự render, không chép tay sang public/. */
function khuonBanDo(): Plugin {
  const files = () => readdirSync(KHUON, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && (TYPES[extname(f.name)] || f.name === 'LICENSE'))
    .map((f) => join(f.parentPath, f.name))
  return {
    name: 'khuon-ban-do-3d',
    configureServer(server) {
      server.middlewares.use('/khuon/ban-do-3d', (q, s, next) => {
        const f = resolve(KHUON, '.' + decodeURIComponent((q.url ?? '/').split('?')[0]))
        const type = TYPES[extname(f)]
        if (!f.startsWith(KHUON + sep) || !type || !statSync(f, { throwIfNoEntry: false })?.isFile()) return next()
        s.setHeader('Content-Type', type); createReadStream(f).pipe(s)
      })
    },
    generateBundle() {
      for (const f of files()) this.emitFile({ type: 'asset', fileName: `khuon/ban-do-3d/${relative(KHUON, f).split(sep).join('/')}`, source: readFileSync(f) })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), khuonBanDo()],
  server: {
    port: 5180, strictPort: true, proxy: { '/api': 'http://127.0.0.1:3200' },
    fs: { allow: ['.', '../engine/trinh-duyet', '../engine/styles/ban-do-3d/fonts'] },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
