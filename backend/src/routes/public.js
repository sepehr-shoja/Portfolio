import { Router } from 'express'
import * as db from '../db.js'
import { rateLimit } from '../auth.js'
import { contactMessage } from '../validate.js'

const r = Router()

r.post(
  '/contact',
  rateLimit({ windowMs: 60 * 60 * 1000, max: 8 }),
  async (req, res) => {
    if (req.body?.tel) return res.json({ ok: true }) // honeypot: pretend success
    const msg = contactMessage(req.body)
    if (!msg) return res.status(400).json({ error: 'invalid message' })
    await db.update((d) => {
      d.messages.unshift(msg)
      d.messages = d.messages.slice(0, 500)
    })
    res.json({ ok: true })
  },
)

export default r
