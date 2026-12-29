import { defineConfig } from 'vite'

import * as catalog from './scripts/catalog.mjs'

export default defineConfig(({command,mode}) => ({
  base: './',
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.studio.local/**', '**/review.local/**'] } },
  plugins: [catalog.portfolio(command === 'serve' && mode.startsWith('draft-') ? mode.slice(6) : undefined)],
}))
