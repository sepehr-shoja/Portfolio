import fs from 'node:fs'
import path from 'node:path'
import { config } from './config.js'
import { seed, defaultTexts, defaultTheme } from './seed.js'

const file = path.join(config.dataDir, 'db.json')
fs.mkdirSync(path.join(config.dataDir, 'uploads'), { recursive: true })

let state = null
let writing = Promise.resolve()

/** Fill anything missing so newly added fields never break older db files. */
function withDefaults(db) {
  const s = seed()
  db.settings = { ...s.settings, ...(db.settings || {}) }
  delete db.settings.business
  db.theme = { ...defaultTheme, ...(db.theme || {}) }
  const t = defaultTexts()
  db.texts = { ...t, ...(db.texts || {}) }
  for (const k of Object.keys(t)) if (typeof t[k] === 'object' && !Array.isArray(t[k])) db.texts[k] = { ...t[k], ...(db.texts[k] || {}) }
  db.images = { ...s.images, ...(db.images || {}) }
  db.categories ||= []
  db.projects ||= []
  db.messages ||= []
  return db
}

export function load() {
  if (fs.existsSync(file)) {
    state = withDefaults(JSON.parse(fs.readFileSync(file, 'utf8')))
  } else {
    state = seed()
    fs.writeFileSync(file, JSON.stringify(state, null, 2))
  }
  return state
}

export const get = () => state

async function persist(next) {
  const tmp = `${file}.${process.pid}.tmp`
  await fs.promises.writeFile(tmp, JSON.stringify(next, null, 2))
  await fs.promises.rename(tmp, file)
  state = next
}

function enqueue(write) {
  const result = writing.then(write)
  writing = result.catch(() => {})
  return result
}

/** Replace the whole state (validated by the caller) and persist atomically. */
export function commit(next) {
  return enqueue(() => persist(next))
}

/** Run a mutator on a deep copy; the result becomes the new state. */
export function update(mutator) {
  return enqueue(async () => {
    const draft = structuredClone(state)
    const out = mutator(draft)
    await persist(draft)
    return out
  })
}
