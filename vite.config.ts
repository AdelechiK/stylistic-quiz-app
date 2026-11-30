import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/stylistic-quiz/',
  plugins: [react()],
  build: {
    assetsInlineLimit: 0,
  },
  experimental: {
    renderBuiltUrl(filename, { hostType }) {
      if (hostType === 'html') return `./${filename}`
      return { relative: true }
    },
  },
})
