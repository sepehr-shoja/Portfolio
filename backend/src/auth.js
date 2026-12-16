import crypto from 'node:crypto'
import { config } from './config.js'

const COOKIE = 'admin_session'
const b64 = (b) => Buffer.from(b).toString('base64url')
const sign = (data) => crypto.createHmac('sha256', config.secret).update(data).digest('base64url')

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest()
  const hb = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(ha, hb)
}

export const checkPassword = (pw) => safeEqual(pw ?? '', config.password)

export function issueToken() {
  const payload = b64(JSON.stringify({ exp: Date.now() + config.sessionDays * 864e5, n: crypto.randomBytes(8).toString('hex') }))
  return `${payload}.${sign(payload)}`
}

function verify(token) {
  if (!token || !token.includes('.')) return false
  const [payload, sig] = token.split('.')
  if (!safeEqual(sig, sign(payload))) return false
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now()
  } catch {
    return false
  }
}

function readCookie(req, name) {
  const raw = req.headers.cookie || ''
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k !== name) continue
    try {
      return decodeURIComponent(v.join('='))
    } catch {
      return ''
    }
  }
  return ''
}

export function setSession(res) {
  res.cookie(COOKIE, issueToken(), {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.secureCookie,
    maxAge: config.sessionDays * 864e5,
    path: '/',
  })
}
export const clearSession = (res) => res.clearCookie(COOKIE, { path: '/' })
export const isAuthed = (req) => verify(readCookie(req, COOKIE))

/** Admin routes: valid cookie + custom header (blocks cross-site form posts). */
export function requireAdmin(req, res, next) {
  if (!isAuthed(req)) return res.status(401).json({ error: 'unauthorized' })
  if (req.method !== 'GET' && req.headers['x-requested-with'] !== 'admin') return res.status(403).json({ error: 'bad request origin' })
  next()
}

/** Tiny in-memory rate limiter (per IP). */
export function rateLimit({ windowMs, max, key = (req) => req.ip }) {
  const hits = new Map()
  setInterval(() => {
    const now = Date.now()
    for (const [k, v] of hits) if (v.reset < now) hits.delete(k)
  }, windowMs).unref()
  return (req, res, next) => {
    const k = key(req)
    const now = Date.now()
    const h = hits.get(k) && hits.get(k).reset > now ? hits.get(k) : { n: 0, reset: now + windowMs }
    h.n++
    hits.set(k, h)
    if (h.n > max) {
      res.set('Retry-After', Math.ceil((h.reset - now) / 1000))
      return res.status(429).json({ error: 'too many attempts, try again later' })
    }
    next()
  }
}
