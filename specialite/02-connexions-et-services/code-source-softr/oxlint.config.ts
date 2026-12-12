import { defineConfig } from 'oxlint'
import { preset } from '@softr/lint'

export default defineConfig({
  extends: [preset],
  ignorePatterns: [
    'node_modules/**',
    'prettier.config.js',
    'softr-env.d.ts',
    '.wrangler/**',
  ],
})
