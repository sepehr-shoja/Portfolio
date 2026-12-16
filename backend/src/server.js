import express from 'express'
import { config } from './config.js'
import * as db from './db.js'
import { uploadDir } from './uploads.js'
import { isAuthed } from './auth.js'
import { previewHandler, publicMedia } from './media-preview.js'
import { assetTags } from './render/assets.js'
import * as pages from './render/pages.js'
import publicRoutes from './routes/public.js'
import adminRoutes from './routes/admin.js'

db.load()

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1) // behind nginx / vite proxy; port is never published directly

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  })
  next()
})

app.get('/healthz', (req, res) => res.json({ ok: true }))

app.use(
  '/uploads',
  (req, res, next) => {
    res.set({
      'Cache-Control': 'private, no-store',
      'Cross-Origin-Resource-Policy': 'same-origin',
    })
    if (!isAuthed(req)) return res.status(401).json({ error: 'unauthorized' })
    next()
  },
  express.static(uploadDir, { cacheControl: false, fallthrough: false, index: false, redirect: false, dotfiles: 'deny' }),
)

app.get('/media-preview/:preview', previewHandler(db.get))

app.use('/api', express.json({ limit: '10mb' }))
app.use('/api/admin', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
}, adminRoutes)
app.use('/api', publicRoutes)

/* ---------------------------------------------------------- SSR pages */

function ctx(req) {
  const d = db.get()
  const media = publicMedia(d)
  return {
    s: d.settings,
    t: d.texts,
    theme: d.theme,
    images: media.images,
    categories: d.categories,
    projects: media.projects,
    head: assetTags(!config.isProd && Boolean(req.headers['x-dev-assets'])),
  }
}

const send = (status, html, res) => res.status(status).set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }).send(html)

for (const [route, page] of [['/', pages.home], ['/work', pages.work], ['/about', pages.about], ['/contact', pages.contact]]) {
  app.get(route, (req, res) => send(200, page(ctx(req)), res))
}

app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'not found' })
  send(404, pages.notFound(ctx(req)), res)
})

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid json' })
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: `file larger than ${config.maxUploadMb}MB` })
  if (err.status === 404 || err.code === 'ENOENT') return res.status(404).json({ error: 'not found' })
  const status = err.status || (err.message?.includes('required') ? 400 : 500)
  if (status === 500) console.error(err)
  res.status(status).json({ error: status === 500 ? 'server error' : err.message })
})

app.listen(config.port, '127.0.0.1', () => console.log(`backend listening on :${config.port} (${config.isProd ? 'production' : 'development'})`))
