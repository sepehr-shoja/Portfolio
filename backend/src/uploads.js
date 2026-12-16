import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import multer from 'multer'
import { config } from './config.js'
import { slugify } from './validate.js'

export const uploadDir = path.join(config.dataDir, 'uploads')

/** Detect the real image type from magic bytes (never trust the client's mimetype/extension). */
export function sniff(buf) {
  if (buf.length < 12) return null
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg'
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (buf.subarray(0, 4).toString() === 'GIF8') return 'gif'
  if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp'
  if (buf.subarray(4, 8).toString() === 'ftyp' && ['avif', 'avis'].includes(buf.subarray(8, 12).toString())) return 'avif'
  return null
}

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxUploadMb * 1024 * 1024, files: 30 },
})

/** Validate + persist uploaded buffers; returns [{ name, url, size }] and skipped names. */
export async function saveFiles(files = []) {
  const saved = []
  const rejected = []
  for (const f of files) {
    const ext = sniff(f.buffer)
    if (!ext) {
      rejected.push(f.originalname)
      continue
    }
    const base = slugify(path.parse(f.originalname).name) || 'image'
    const name = `${base.slice(0, 40)}-${crypto.randomBytes(4).toString('hex')}.${ext}`
    await fs.promises.writeFile(path.join(uploadDir, name), f.buffer)
    saved.push({ name, url: `/uploads/${name}`, size: f.size })
  }
  return { saved, rejected }
}

export async function listFiles() {
  const names = await fs.promises.readdir(uploadDir)
  const out = []
  for (const name of names) {
    if (!/^[\w.-]+$/.test(name)) continue
    const st = await fs.promises.stat(path.join(uploadDir, name))
    if (st.isFile()) out.push({ name, url: `/uploads/${name}`, size: st.size, date: st.mtime.toISOString() })
  }
  return out.sort((a, b) => b.date.localeCompare(a.date))
}

export async function removeFile(name) {
  if (!/^[\w.-]+$/.test(name) || name.includes('..')) throw new Error('bad name')
  await fs.promises.unlink(path.join(uploadDir, name))
}
