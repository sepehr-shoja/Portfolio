import { defineConfig } from 'vite'
import { copyFileSync, cpSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const backend = process.env.BACKEND_URL || 'http://127.0.0.1:4000'

// URLs Vite serves itself in dev. Everything else without a file extension is a page
// rendered by the backend (SSR), which also covers client-side (barba) navigations.
const OWN = /^\/(@|src\/|node_modules\/|admin(\/|$)|favicon|images\/)/

export default defineConfig(({ command, mode }) => ({
  plugins: command === 'build' && mode === 'iis' ? [{
    name: 'portfolio-iis-deploy-files',
    writeBundle({ dir }) {
      const source = path.join(root, 'deploy', 'iis')
      copyFileSync(path.join(source, 'web.config'), path.join(dir, 'web.config'))
      cpSync(path.join(source, 'public'), dir, { recursive: true })
    },
  }] : [],
  root: path.join(root, 'app'),
  publicDir: path.join(root, 'app', 'public'),
  appType: 'mpa',
  server: {
    host: true,
    port: 5173,
    watch: { usePolling: !!process.env.CHOKIDAR_USEPOLLING },
    proxy: {
      '/api': { target: backend },
      '/uploads': { target: backend },
      '/media-preview': { target: backend },
      '/': {
        target: backend,
        headers: { 'x-dev-assets': '1' },
        bypass(req) {
          const p = (req.url || '').split('?')[0]
          if (p === '/admin') return '/admin/'
          if (OWN.test(p) || path.extname(p)) return req.url
        },
      },
    },
  },
  build: {
    outDir: path.join(root, 'dist'),
    emptyOutDir: true,
    target: 'es2020',
    manifest: true,
    rollupOptions: {
      input: {
        main: path.join(root, 'app', 'src', 'main.js'),
        admin: path.join(root, 'app', 'admin', 'index.html'),
      },
    },
  },
}))
