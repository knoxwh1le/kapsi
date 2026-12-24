import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import path from 'node:path'
export default defineConfig({
  root: 'client',
  plugins: [react(), tailwind()],
  server: { fs: { allow: [path.resolve('client'), path.resolve('node_modules')] } },
  build: { outDir: '../dist', emptyOutDir: true },
})
