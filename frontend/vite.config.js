import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Relative asset paths allow the same build to work on GitHub Pages
// subdirectories and Vercel's root deployment.
export default defineConfig({
  base: './',
  devtools: {
    // Remove this `apply` property to disable devtools behavior in production.
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
})
