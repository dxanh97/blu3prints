import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// Card images live in ../Room Cards (outside the app root), so allow Vite to serve them.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    fs: { allow: [path.resolve(__dirname, '..')] },
  },
})
