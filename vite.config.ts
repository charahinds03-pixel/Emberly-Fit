import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build:preview` makes one self-contained HTML file (demo mode) for quick sharing.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'preview-html' ? [react(), viteSingleFile()] : [react()],
  build: mode === 'preview-html' ? { outDir: 'dist-preview' } : {},
}))
