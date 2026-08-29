import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages serves this repo from a /hardwood/ subpath, not the domain root —
// only applied for that build (see .github/workflows/deploy-pages.yml), so local
// dev keeps serving from '/'.
export default defineConfig({
  base: process.env.GITHUB_PAGES ? '/hardwood/' : '/',
  plugins: [react(), tailwindcss()],
})
