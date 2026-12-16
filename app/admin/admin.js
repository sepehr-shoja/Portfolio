import '@fontsource-variable/inter-tight'
import './admin.css'
import { h, api, clear, run, stagger, busy } from './lib.js'
import { S, refresh, unread } from './store.js'
import { dashboard, projects, projectEditor, categories } from './views-content.js'
import { appearance, content, settings } from './views-site.js'
import { media, messages, backup } from './views-misc.js'

const app = document.getElementById('app')

const icon = (d) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  s.setAttribute('viewBox', '0 0 24 24')
  s.setAttribute('width', '18')
  s.setAttribute('height', '18')
  s.setAttribute('fill', 'none')
  s.setAttribute('stroke', 'currentColor')
  s.setAttribute('stroke-width', '1.8')
  s.setAttribute('stroke-linecap', 'round')
  s.setAttribute('stroke-linejoin', 'round')
  s.innerHTML = d // static literals only
  return s
}

const NAV = [
  ['dashboard', 'Dashboard', '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>'],
  ['projects', 'Projects', '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>'],
  ['categories', 'Categories', '<path d="M3 12l9-9h8v8l-9 9z"/><circle cx="16" cy="8" r="1.2"/>'],
  ['appearance', 'Appearance', '<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="15.5" cy="10" r="1.2"/><path d="M12 21a3 3 0 010-6h1.5a1.5 1.5 0 000-3"/>'],
  ['content', 'Content', '<path d="M4 6h16M4 12h16M4 18h10"/>'],
  ['settings', 'Site settings', '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3h0a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5h0a1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8v0a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>'],
  ['media', 'Media', '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/>'],
  ['messages', 'Messages', '<path d="M4 5h16v12H8l-4 4z"/>'],
  ['backup', 'Backup', '<path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3"/>'],
]

/* ---------------------------------------------------------------- login */

function loginScreen() {
  clear(app)
  const pw = h('input', { type: 'password', autocomplete: 'current-password', required: true, autofocus: true, 'aria-label': 'Password' })
  const err = h('div', { class: 'err-text', role: 'alert' })
  const btn = h('button', { class: 'btn primary', type: 'submit', style: { width: '100%', padding: '11px' } }, 'Sign in')
  const form = h('form', null,
    h('div', { class: 'brand' }, h('i', null, '◆'), 'Portfolio admin'),
    h('div', null, h('h1', null, 'Welcome back'), h('p', { class: 'muted', style: { marginTop: '4px' } }, 'Enter the admin password to continue.')),
    h('label', { class: 'field' }, 'Password', pw),
    err,
    btn,
  )
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    err.textContent = ''
    busy(btn, true)
    try {
      await api('POST', '/login', { password: pw.value })
      await boot()
    } catch (x) {
      err.textContent = x.status === 429 ? 'Too many attempts. Try again in a few minutes.' : 'Wrong password.'
      form.classList.remove('shake')
      void form.offsetWidth
      form.classList.add('shake')
      pw.select()
    }
    busy(btn, false)
  })
  app.append(h('div', { class: 'login' }, form))
  pw.focus()
}

/* ---------------------------------------------------------------- shell */

let viewEl
let navEl
let progress

function shell() {
  clear(app)
  navEl = h('nav', { class: 'nav', 'aria-label': 'Admin sections' })
  viewEl = h('main', { class: 'main', id: 'view' })
  progress = h('div', { class: 'progress' })
  app.append(
    progress,
    h('div', { class: 'shell' },
      h('aside', { class: 'side' },
        h('div', { class: 'brand' }, h('i', null, '◆'), 'Portfolio admin'),
        navEl,
        h('div', { class: 'side-foot' },
          h('a', { href: '/', target: '_blank', rel: 'noopener' }, icon('<path d="M14 3h7v7M21 3l-9 9M10 5H5a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-5"/>'), h('span', { class: 'lbl' }, 'View site')),
          h('button', { onclick: logout }, icon('<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>'), h('span', { class: 'lbl' }, 'Sign out')),
        ),
      ),
      viewEl,
    ),
  )
  paintNav()
}

function paintNav(active = '') {
  if (!navEl) return
  clear(navEl)
  const n = unread()
  NAV.forEach(([key, label, d]) =>
    navEl.append(h('a', { href: `#/${key}`, class: key === active ? 'active' : '', 'aria-current': key === active ? 'page' : null }, icon(d), h('span', { class: 'lbl' }, label), key === 'messages' && n ? h('span', { class: 'badge' }, n) : null)),
  )
}

async function logout() {
  await api('POST', '/logout').catch(() => {})
  S.data = null
  loginScreen()
}

/* --------------------------------------------------------------- router */

const ROUTES = {
  dashboard: (v) => dashboard(v),
  projects: (v, a) => (a ? projectEditor(v, a) : projects(v)),
  categories: (v) => categories(v),
  appearance: (v) => appearance(v),
  content: (v, a) => content(v, a),
  settings: (v) => settings(v),
  media: (v) => media(v),
  messages: (v) => messages(v),
  backup: (v) => backup(v),
}

let token = 0
async function route() {
  if (!S.data || !viewEl) return
  const [name = 'dashboard', arg] = location.hash.replace(/^#\/?/, '').split('/')
  const key = ROUTES[name] ? name : 'dashboard'
  const mine = ++token
  paintNav(key)
  clear(viewEl)
  document.title = `${NAV.find((n) => n[0] === key)[1]} · Admin`
  window.scrollTo(0, 0)
  const holder = h('div', { class: 'view-in' })
  progress.className = 'progress run'
  await run(async () => ROUTES[key](holder, arg))
  if (mine !== token) return
  stagger(holder)
  viewEl.append(holder)
  progress.className = 'progress done'
  setTimeout(() => mine === token && (progress.className = 'progress'), 400)
}

window.addEventListener('hashchange', route)
window.addEventListener('admin:data', () => paintNav(location.hash.replace(/^#\/?/, '').split('/')[0]))
window.addEventListener('admin:unauth', () => {
  S.data = null
  loginScreen()
})

async function boot() {
  const me = await fetch('/api/admin/me', { credentials: 'same-origin' }).then((r) => r.json()).catch(() => ({ authed: false }))
  if (!me.authed) return loginScreen()
  await refresh()
  shell()
  if (!location.hash) location.hash = '#/dashboard'
  route()
}

boot()
