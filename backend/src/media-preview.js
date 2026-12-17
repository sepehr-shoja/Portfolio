import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { config } from './config.js'
import { uploadDir } from './uploads.js'

const MAX_DIMENSION = 1440
const HERO_MAX_DIMENSION = 3840
const MAX_INPUT_PIXELS = 100_000_000
const cacheDir = path.join(config.dataDir, 'media-previews')
const keyOf = (...parts) => createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 32)

let lastState
let projection
const pending = new Map()
let queue = Promise.resolve()

function uploadName(url) {
  const match = /^\/uploads\/([a-z0-9][a-z0-9._-]{0,110}\.(?:jpe?g|png|webp|gif|avif))$/i.exec(url || '')
  return match && !match[1].includes('..') ? match[1] : ''
}

/** Only media referenced by the public site can be served as a preview. */
export function publicMedia(state) {
  if (state === lastState) return projection
  const entries = new Map()
  const brand = String(state.settings.heroName || 'Portfolio').replace(/[\u0000-\u001f\u007f]/g, ' ').trim()
  const mark = [...brand].slice(0, 36).join('')
  const preview = (url, watermark, hero = false) => {
    const name = uploadName(url)
    if (!name) return ''
    const id = keyOf(hero ? 'hero-media-v1' : 'media-v1', name, watermark)
    entries.set(id, { name, watermark, hero })
    return `/media-preview/${id}.webp`
  }
  const item = (image) => ({ ...image, src: preview(image?.src, mark) })
  const projects = state.projects.filter((p) => p.published).map((p) => ({
    ...p,
    thumb: preview(p.thumb, mark),
    images: p.type === 'compare' ? [] : (p.images || []).slice(0, p.type === 'single' ? 1 : undefined).map(item),
    before: p.type === 'compare' ? item(p.before) : undefined,
    after: p.type === 'compare' ? item(p.after) : undefined,
  }))
  const images = Object.fromEntries(Object.entries(state.images).map(([slot, src]) => [
    slot,
    slot === 'home.portrait' ? preview(src, mark || 'Portfolio', true) : preview(src, ''),
  ]))
  projection = { images, projects, entries }
  lastState = state
  return projection
}

function watermark(width, height, label, hero) {
  const base = Math.min(width, height)
  if (!label || base < 64) return null
  const inset = Math.max(4, Math.round(base * 0.026))
  const font = Math.max(8, Math.min(hero ? 42 : 23, Math.round(base * 0.029)))
  const pad = Math.max(4, Math.round(font * 0.55))
  const boxWidth = Math.min(width - 2 * inset, Math.ceil([...label].length * font * 0.68) + 2 * pad)
  const boxHeight = font + 2 * pad
  const x = width - inset - boxWidth
  const y = height - inset - boxHeight
  const text = label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect x="${x}" y="${y}" width="${boxWidth}" height="${boxHeight}" rx="${pad}" fill="black" fill-opacity=".48"/>
    <text x="${x + boxWidth / 2}" y="${y + pad + Math.round(font * .83)}" text-anchor="middle" fill="white"
      fill-opacity=".90" font-family="Arial, sans-serif" font-weight="600" font-size="${font}">${text}</text>
  </svg>`)
}

async function render(original, target, entry) {
  const image = sharp(original, { animated: true, limitInputPixels: MAX_INPUT_PIXELS })
  const meta = await image.metadata()
  const frames = meta.pages || 1
  const w = frames > 1 ? meta.width : meta.autoOrient?.width || meta.width
  const h = frames > 1 ? meta.pageHeight : meta.autoOrient?.height || meta.height
  if (!w || !h || w * h * frames > MAX_INPUT_PIXELS) throw Object.assign(new Error('Image is too large to preview'), { status: 422 })
  const max = entry.hero ? HERO_MAX_DIMENSION : MAX_DIMENSION
  const dimensionLimit = frames > 1 ? Math.min(1000, max) : max
  const scale = Math.min(1, dimensionLimit / w, dimensionLimit / h)
  const width = Math.max(1, Math.round(w * scale))
  const height = Math.max(1, Math.round(h * scale))
  if (frames === 1) image.autoOrient()
  image.resize({ width, height, fit: 'fill' })
  const mark = watermark(width, height, entry.watermark, entry.hero)
  if (mark) image.composite([{ input: mark, gravity: 'northwest', tile: frames > 1 }])
  // WebP encoding omits EXIF, XMP and other source metadata by default.
  const temp = `${target}.${randomUUID()}.tmp`
  try {
    const encoding = entry.hero && frames === 1
      ? { quality: 94, effort: 4, smartSubsample: true }
      : { quality: 76, effort: 3 }
    await image.webp(encoding).toFile(temp)
    await fs.rename(temp, target)
  } finally {
    await fs.rm(temp, { force: true })
  }
}

async function cachedPreview(entry) {
  const original = path.join(uploadDir, entry.name)
  const stat = await fs.lstat(original)
  if (!stat.isFile()) throw Object.assign(new Error('Preview not found'), { status: 404 })
  const key = keyOf(entry.hero ? 'hero-webp-v1' : 'webp-v1', entry.name, entry.watermark, stat.size, stat.mtimeMs)
  const target = path.join(cacheDir, `${key}.webp`)
  try {
    await fs.access(target)
    return target
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  if (pending.has(key)) return pending.get(key)

  const work = queue.then(async () => {
    await fs.mkdir(cacheDir, { recursive: true })
    await render(original, target, entry)
    return target
  }).finally(() => pending.delete(key))
  pending.set(key, work)
  queue = work.catch(() => {})
  return work
}

export async function warmMediaPreviews(state) {
  const results = { ready: 0, failed: [] }
  for (const entry of publicMedia(state).entries.values()) {
    try {
      await cachedPreview(entry)
      results.ready++
    } catch (error) {
      results.failed.push({ name: entry.name, reason: error.code || error.message })
    }
  }
  return results
}

export function previewHandler(getState) {
  return async (req, res, next) => {
    const id = req.params.preview.match(/^([0-9a-f]{32})\.webp$/)?.[1]
    const entry = publicMedia(getState()).entries.get(id)
    if (!entry) return res.status(404).set('Cache-Control', 'no-store').json({ error: 'not found' })

    try {
      const file = await cachedPreview(entry)
      // An edit during rendering may have made this media private.
      if (!publicMedia(getState()).entries.has(id)) return res.status(404).set('Cache-Control', 'no-store').json({ error: 'not found' })
      res.set({
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=0, must-revalidate, no-transform',
        'Cross-Origin-Resource-Policy': 'same-origin',
      })
      res.sendFile(file, { cacheControl: false, dotfiles: 'deny' }, (error) => {
        if (error) next(error)
      })
    } catch (error) {
      res.set('Cache-Control', 'no-store')
      if (error.code === 'ENOENT' || error.status === 404) return res.status(404).json({ error: 'not found' })
      console.error('Media preview failed:', error.message)
      return res.status(422).json({ error: 'image preview unavailable' })
    }
  }
}
