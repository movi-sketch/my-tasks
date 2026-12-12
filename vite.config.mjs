import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const dist = fileURLToPath(new URL('./dist', import.meta.url))

/**
 * GitHub Pages не умеет переписывать маршруты SPA на index.html. Копия index.html
 * в 404.html отдаёт приложение для /task/:id и /reset-password при прямом заходе.
 */
function spaFallback() {
  return {
    name: 'spa-404-fallback',
    apply: 'build',
    closeBundle() {
      copyFileSync(join(dist, 'index.html'), join(dist, '404.html'))
    },
  }
}

function securityMeta() {
  let supabaseOrigin = 'https://*.supabase.co'
  if (process.env.VITE_SUPABASE_URL) {
    try {
      supabaseOrigin = new URL(process.env.VITE_SUPABASE_URL).origin
    } catch {
      // Оставляем wildcard, если URL задан неверно.
    }
  }

  const csp = [
    "default-src 'self'",
    `connect-src 'self' ${supabaseOrigin}`,
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')

  return {
    name: 'security-meta',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: csp },
          injectTo: 'head-prepend',
        },
        {
          tag: 'meta',
          attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' },
          injectTo: 'head',
        },
      ]
    },
  }
}

export default defineConfig({
  // GitHub Pages project site: в CI VITE_BASE=/my-tasks/, локально '/'.
  base: process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss(), spaFallback(), securityMeta()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
})
