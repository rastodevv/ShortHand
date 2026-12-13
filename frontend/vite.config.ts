/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// The browser gets only the two public Supabase values from the project's .env, never the
// service key or OpenAI keys: they are named one by one here.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '..', ['SUPABASE_URL', 'SUPABASE_ANON_KEY'])
  // Without them the site builds but nobody can sign in: better a failed deploy than that.
  if (process.env.VERCEL && !(env.SUPABASE_URL && env.SUPABASE_ANON_KEY))
    throw new Error('Set SUPABASE_URL and SUPABASE_ANON_KEY in the Vercel project (docs/DEPLOY.md), then redeploy.')
  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(env.SUPABASE_URL ?? ''),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(env.SUPABASE_ANON_KEY ?? ''),
    },
    // Fonts and other assets stay files: inlined data: URLs would break the strict CSP
    // (web/urls.py), which a real check showed blocking the font.
    build: { assetsInlineLimit: 0 },
    // fs.allow: the standards page reads docs/RULES.md; allow that one file, not the whole
    // project (which holds .env), next to the frontend folder itself.
    server: {
      port: 5173,
      proxy: { '/api': 'http://127.0.0.1:8000' },
      fs: { allow: ['.', '../docs/RULES.md', '../docs/PAPER.md'] },
    },
    test: { environment: 'node', include: ['src/**/*.test.ts'] }, // e2e/ is Playwright's
  }
})
