import crypto from 'node:crypto'
import { defaultTexts, defaultTheme } from './seed.js'
import { MAX_VIDEO_LINKS, VIDEO_LINK_HELP, videoSource } from './video.js'

const str = (v, max = 500, fallback = '') => (typeof v === 'string' ? v.trim().slice(0, max) : fallback)
export const rid = (prefix) => `${prefix}-${crypto.randomBytes(5).toString('hex')}`

export const slugify = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)

export function hex(v, fallback) {
  if (typeof v !== 'string') return fallback
  let h = v.trim()
  if (/^#[0-9a-f]{3}$/i.test(h)) h = '#' + [...h.slice(1)].map((x) => x + x).join('')
  return /^#[0-9a-f]{6}$/i.test(h) ? h.toUpperCase() : fallback
}

/** Only our own uploads or absolute http(s) URLs may be used as image sources. */
export function imageSrc(v) {
  if (typeof v !== 'string') return ''
  const s = v.trim()
  if (/^\/uploads\/[\w.-]+$/.test(s)) return s
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s) && s.length < 1000) return s
  return ''
}

export function link(v) {
  const s = str(v, 500)
  if (!s) return '#'
  return /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(s) ? s : `https://${s}`
}

export const theme = (input) => {
  const out = {}
  for (const k of Object.keys(defaultTheme)) out[k] = hex(input?.[k], defaultTheme[k])
  return out
}

/** Copy `input` into the shape of `template`; unknown keys are dropped, types enforced. */
function like(template, input) {
  if (typeof template === 'string') return typeof input === 'string' ? input.slice(0, 2000) : template
  if (Array.isArray(template)) {
    if (!Array.isArray(input)) return template
    if (typeof template[0] === 'string') return input.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, 200)).slice(0, 30)
    return input.slice(0, 8).map((x) => like(template[0], x))
  }
  const out = {}
  for (const k of Object.keys(template)) out[k] = like(template[k], input?.[k])
  return out
}

export const texts = (input) => {
  const out = like(defaultTexts(), input)
  if (!out.greetings.length) out.greetings = defaultTexts().greetings
  if (!out.about.services.length) out.about.services = defaultTexts().about.services
  return out
}

function timezone(v, fallback) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: v })
    return v
  } catch {
    return fallback
  }
}

export function settings(input, current) {
  const i = input || {}
  return {
    siteTitle: str(i.siteTitle, 120, current.siteTitle) || current.siteTitle,
    description: str(i.description, 300, current.description),
    heroName: str(i.heroName, 60, current.heroName) || current.heroName,
    location: str(i.location, 80, current.location),
    timezone: timezone(str(i.timezone, 60, current.timezone), current.timezone),
    email: str(i.email, 120, current.email),
    phone: str(i.phone, 40, current.phone),
    showEmail: typeof i.showEmail === 'boolean' ? i.showEmail : current.showEmail,
    showPhone: typeof i.showPhone === 'boolean' ? i.showPhone : current.showPhone,
    version: str(i.version, 60, current.version),
    showLocated: typeof i.showLocated === 'boolean' ? i.showLocated : current.showLocated,
    defaultView: ['grid', 'list'].includes(i.defaultView) ? i.defaultView : current.defaultView,
    workGridShowText: typeof i.workGridShowText === 'boolean' ? i.workGridShowText : current.workGridShowText === true,
    workAutoAdvance: typeof i.workAutoAdvance === 'boolean' ? i.workAutoAdvance : current.workAutoAdvance === true,
    socials: Array.isArray(i.socials)
      ? i.socials
          .slice(0, 12)
          .map((x) => ({ label: str(x?.label, 40), url: link(x?.url) }))
          .filter((x) => x.label)
      : current.socials,
  }
}

export function images(input, current) {
  const out = {}
  for (const k of Object.keys(current)) out[k] = input && k in input ? imageSrc(input[k]) : current[k]
  return out
}

function categoryName(input) {
  const name = str(input, 40)
  if (!name) throw new Error('category name required')
  return name
}

export function category(input, db, id) {
  const name = categoryName(input?.name)
  const base = slugify(input?.slug || name) || 'category'
  let slug = base
  for (let n = 2; db.categories.some((c) => c.slug === slug && c.id !== id); n++) slug = `${base}-${n}`
  return { id: id || rid('cat'), name, slug }
}

export function categoryList(input, current) {
  const existing = new Map(current.map((c) => [c.id, c]))
  const ids = new Set()
  const reserved = { categories: [] }
  for (const item of input) {
    if (item?.id === undefined) continue
    const saved = existing.get(item.id)
    if (!saved || ids.has(item.id)) throw Object.assign(new Error('Invalid category ID'), { status: 400 })
    ids.add(item.id)
    if (item.slug === saved.slug) reserved.categories.push(saved)
  }

  return input.map((item) => {
    const saved = existing.get(item?.id)
    if (saved && item.slug === saved.slug) {
      return item.name === saved.name ? saved : { ...saved, name: categoryName(item.name) }
    }
    const validated = category(item, reserved, item?.id)
    reserved.categories.push(validated)
    return validated
  })
}

const imgItem = (x) => ({ src: imageSrc(x?.src), alt: str(x?.alt, 200) })

export function project(input, db, id) {
  const title = str(input?.title, 120)
  if (!title) throw new Error('project title required')
  const base = slugify(input?.slug || title) || 'project'
  let slug = base
  for (let n = 2; db.projects.some((p) => p.slug === slug && p.id !== id); n++) slug = `${base}-${n}`
  const year = Number.parseInt(input?.year, 10)
  const type = ['single', 'group', 'compare'].includes(input?.type) ? input.type : 'single'
  const catIds = new Set(db.categories.map((c) => c.id))
  const images = Array.isArray(input?.images) ? input.images.slice(0, 60).map(imgItem) : []
  const urls = Array.isArray(input?.videos) && type !== 'compare' ? input.videos : []
  const videos = []
  const limit = type === 'single' ? 1 : MAX_VIDEO_LINKS
  for (const value of urls) {
    if (typeof value === 'string' && !value.trim()) continue
    const video = videoSource(value)
    if (!video) throw Object.assign(new Error(VIDEO_LINK_HELP), { status: 400 })
    if (videos.length >= limit) throw Object.assign(new Error(`You can add up to ${limit} video links.`), { status: 400 })
    videos.push(video.url)
  }
  if (type === 'single' && videos.length && images.some(({ src }) => src)) {
    throw Object.assign(new Error('Choose one image or one video for Single content.'), { status: 400 })
  }

  return {
    id: id || rid('p'),
    slug,
    title,
    location: str(input?.location, 80),
    services: str(input?.services, 120),
    year: year >= 1900 && year <= 2100 ? year : new Date().getFullYear(),
    color: hex(input?.color, '#D9DADC'),
    categoryIds: Array.isArray(input?.categoryIds) ? [...new Set(input.categoryIds.filter((x) => catIds.has(x)))] : [],
    type,
    thumb: imageSrc(input?.thumb),
    images: videos.length && type === 'single' ? [] : images,
    videos,
    before: imgItem(input?.before),
    after: imgItem(input?.after),
    published: input?.published !== false,
  }
}

export function contactMessage(input) {
  const name = str(input?.name, 100)
  const email = str(input?.email, 150)
  const message = str(input?.message, 5000)
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !message) return null
  return {
    id: rid('m'),
    date: new Date().toISOString(),
    read: false,
    name,
    email,
    company: str(input?.company, 150),
    service: str(input?.service, 200),
    message,
  }
}
