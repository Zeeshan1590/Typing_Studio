import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import path from 'node:path'
export default defineConfig({
  root: 'apps/desktop/renderer', base: './', plugins: [react(), tailwind()],
  build: { outDir: '../../../dist', emptyOutDir: true, target: 'es2022' },
  test: { root: path.resolve('.'), include: ['tests/**/*.test.{ts,tsx}'], environment: 'node' }
})
