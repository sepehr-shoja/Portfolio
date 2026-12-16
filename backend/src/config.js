import path from 'node:path'
import crypto from 'node:crypto'

const env = process.env
const isProd = env.NODE_ENV === 'production'

if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 8) {
  console.error('FATAL: set ADMIN_PASSWORD (min 8 chars) in the .env file in the project root.')
  process.exit(1)
}

export const config = {
  isProd,
  port: Number(env.BACKEND_PORT) || 4000,
  password: env.ADMIN_PASSWORD,
  // a missing secret only invalidates sessions on restart, never weakens them
  secret: env.SESSION_SECRET && env.SESSION_SECRET.length >= 16 ? env.SESSION_SECRET : crypto.randomBytes(32).toString('hex'),
  sessionDays: Number(env.SESSION_DAYS) || 7,
  secureCookie: env.COOKIE_SECURE === 'true',
  dataDir: path.resolve(env.DATA_DIR || './data'),
  manifestPath: path.resolve(env.MANIFEST_PATH || '../dist/.vite/manifest.json'),
  maxUploadMb: Number(env.MAX_UPLOAD_MB) || 15,
}
