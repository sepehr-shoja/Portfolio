import express, { Router } from 'express'
import { isDeepStrictEqual } from 'node:util'
import * as db from '../db.js'
import * as v from '../validate.js'
import { checkPassword, setSession, clearSession, isAuthed, requireAdmin, rateLimit } from '../auth.js'
import { upload, saveFiles, listFiles, removeFile } from '../uploads.js'
import { seed } from '../seed.js'

const r = Router()
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

/* ------------------------------------------------------------- session */

r.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), (req, res) => {
  if (!checkPassword(req.body?.password)) return res.status(401).json({ error: 'wrong password' })
  setSession(res)
  res.json({ ok: true })
})

r.post('/logout', (req, res) => {
  clearSession(res)
  res.json({ ok: true })
})

r.get('/me', (req, res) => res.json({ authed: isAuthed(req) }))

// everything below needs a valid session
r.use(requireAdmin)

const snapshot = () => db.get()

r.get('/state', (req, res) => res.json(snapshot()))

/* ------------------------------------------------------------ singletons */

r.put('/settings', wrap(async (req, res) => {
  const settings = await db.update((d) => (d.settings = v.settings(req.body, d.settings)))
  res.json(settings)
}))

r.put('/theme', wrap(async (req, res) => {
  await db.update((d) => { d.theme = v.theme(req.body) })
  res.json(snapshot().theme)
}))

r.put('/texts', wrap(async (req, res) => {
  await db.update((d) => { d.texts = v.texts(req.body) })
  res.json(snapshot().texts)
}))

r.put('/images', wrap(async (req, res) => {
  await db.update((d) => { d.images = v.images(req.body, d.images) })
  res.json(snapshot().images)
}))

/* ------------------------------------------------------------ categories */

r.put('/categories', wrap(async (req, res) => {
  const { previous, categories } = req.body || {}
  if (!Array.isArray(previous) || !Array.isArray(categories)) {
    return res.status(400).json({ error: 'Category lists are required' })
  }

  const saved = await db.update((d) => {
    if (!isDeepStrictEqual(previous, d.categories)) {
      throw Object.assign(new Error('Categories changed. Reload the page to see the latest version.'), { status: 409 })
    }
    const next = v.categoryList(categories, d.categories)
    const remaining = new Set(next.map((c) => c.id))
    const removed = new Set(d.categories.map((c) => c.id).filter((id) => !remaining.has(id)))
    d.categories = next
    d.projects.forEach((p) => { p.categoryIds = p.categoryIds.filter((id) => !removed.has(id)) })
    return next
  })
  res.json(saved)
}))

r.post('/categories', wrap(async (req, res) => {
  let created
  await db.update((d) => { created = v.category(req.body, d); d.categories.push(created) })
  res.status(201).json(created)
}))

r.put('/categories/:id', wrap(async (req, res) => {
  let out
  await db.update((d) => {
    const i = d.categories.findIndex((c) => c.id === req.params.id)
    if (i < 0) throw Object.assign(new Error('not found'), { status: 404 })
    out = d.categories[i] = v.category(req.body, d, req.params.id)
  })
  res.json(out)
}))

r.delete('/categories/:id', wrap(async (req, res) => {
  await db.update((d) => {
    d.categories = d.categories.filter((c) => c.id !== req.params.id)
    d.projects.forEach((p) => { p.categoryIds = p.categoryIds.filter((x) => x !== req.params.id) })
  })
  res.json({ ok: true })
}))

r.put('/categories-order', wrap(async (req, res) => {
  await db.update((d) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids : []
    d.categories.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
  })
  res.json({ ok: true })
}))

/* -------------------------------------------------------------- projects */

r.post('/projects', wrap(async (req, res) => {
  let created
  await db.update((d) => { created = v.project(req.body, d); d.projects.unshift(created) })
  res.status(201).json(created)
}))

r.put('/projects/:id', wrap(async (req, res) => {
  let out
  await db.update((d) => {
    const i = d.projects.findIndex((p) => p.id === req.params.id)
    if (i < 0) throw Object.assign(new Error('not found'), { status: 404 })
    out = d.projects[i] = v.project(req.body, d, req.params.id)
  })
  res.json(out)
}))

r.put('/projects/:id/published', wrap(async (req, res) => {
  const published = req.body?.published
  if (typeof published !== 'boolean') return res.status(400).json({ error: 'Published status must be a boolean' })

  await db.update((d) => {
    const project = d.projects.find((item) => item.id === req.params.id)
    if (!project) throw Object.assign(new Error('not found'), { status: 404 })
    project.published = published
  })
  res.json({ published })
}))

r.delete('/projects/:id', wrap(async (req, res) => {
  await db.update((d) => { d.projects = d.projects.filter((p) => p.id !== req.params.id) })
  res.json({ ok: true })
}))

r.put('/projects-order', wrap(async (req, res) => {
  await db.update((d) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids : []
    d.projects.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
  })
  res.json({ ok: true })
}))

/* ----------------------------------------------------------------- media */

const used = (name) => JSON.stringify(db.get()).includes(`/uploads/${name}`)

r.get('/media', wrap(async (req, res) => {
  const files = await listFiles()
  res.json(files.map((f) => ({ ...f, used: used(f.name) })))
}))

r.post('/media', upload.array('files', 30), wrap(async (req, res) => {
  const out = await saveFiles(req.files)
  res.status(out.saved.length ? 201 : 400).json(out)
}))

r.delete('/media/:name', wrap(async (req, res) => {
  if (used(req.params.name) && req.query.force !== '1') return res.status(409).json({ error: 'file in use' })
  await removeFile(req.params.name).catch(() => {})
  res.json({ ok: true })
}))

/* -------------------------------------------------------------- messages */

r.put('/messages/:id', wrap(async (req, res) => {
  await db.update((d) => {
    const m = d.messages.find((x) => x.id === req.params.id)
    if (m) m.read = req.body?.read !== false
  })
  res.json({ ok: true })
}))

r.delete('/messages/:id', wrap(async (req, res) => {
  await db.update((d) => { d.messages = d.messages.filter((m) => m.id !== req.params.id) })
  res.json({ ok: true })
}))

/* ------------------------------------------------------- backup / reset */

r.get('/export', (req, res) => {
  res.set('Content-Disposition', 'attachment; filename="portfolio-backup.json"')
  res.json(snapshot())
})

r.post('/import', express.json({ limit: '10mb' }), wrap(async (req, res) => {
  const b = req.body
  if (!b || typeof b !== 'object' || !Array.isArray(b.projects)) return res.status(400).json({ error: 'not a backup file' })
  await db.update((d) => {
    d.settings = v.settings(b.settings, d.settings)
    d.theme = v.theme(b.theme)
    d.texts = v.texts(b.texts)
    d.images = v.images(b.images, d.images)
    d.categories = []
    for (const c of Array.isArray(b.categories) ? b.categories : []) {
      const nc = v.category(c, d, typeof c.id === 'string' ? c.id : undefined)
      d.categories.push(nc)
    }
    d.projects = []
    for (const p of b.projects.slice(0, 500)) d.projects.push(v.project(p, d, typeof p.id === 'string' ? p.id : undefined))
  })
  res.json({ ok: true })
}))

r.post('/reset', wrap(async (req, res) => {
  if (req.body?.confirm !== 'RESET') return res.status(400).json({ error: 'confirmation required' })
  const s = seed()
  await db.update((d) => {
    Object.assign(d, { settings: s.settings, theme: s.theme, texts: s.texts, images: s.images, categories: s.categories, projects: s.projects })
  })
  res.json({ ok: true })
}))

export default r
