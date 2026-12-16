import fs from 'node:fs'
import { config } from '../config.js'

let cache = { mtime: 0, html: '' }

/** <script>/<link> tags for the public site. Dev server mode is chosen per request. */
export function assetTags(dev) {
  if (dev) {
    return `<script type="module" src="/@vite/client"></script>\n  <script type="module" src="/src/main.js"></script>`
  }
  try {
    const mtime = fs.statSync(config.manifestPath).mtimeMs
    if (mtime !== cache.mtime) {
      const manifest = JSON.parse(fs.readFileSync(config.manifestPath, 'utf8'))
      const entry = manifest['src/main.js']
      if (!entry) throw new Error('src/main.js missing in manifest')
      const css = (entry.css || []).map((f) => `<link rel="stylesheet" href="/${f}"/>`)
      cache = { mtime, html: `${css.join('\n  ')}\n  <script type="module" src="/${entry.file}"></script>` }
    }
    return cache.html
  } catch (err) {
    console.error('manifest not available:', err.message)
    return '<!-- frontend build not found: run `npm run build` -->'
  }
}
