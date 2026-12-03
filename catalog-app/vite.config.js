import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const rootDir = dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Prefer an open port; defense runner may override via --port
    strictPort: false,
    fs: {
      allow: [resolve(rootDir, '..')],
    },
  },
  preview: {
    strictPort: false,
  },
  appType: 'spa',
})
