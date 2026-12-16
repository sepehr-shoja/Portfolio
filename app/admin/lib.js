// Tiny DOM + UI helpers for the admin SPA (no framework, no innerHTML with data).

export function h(tag, props, ...kids) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue
    if (k === 'class') el.className = v
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v)
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v)
    else if (['value', 'checked', 'disabled', 'selected', 'hidden', 'draggable'].includes(k)) el[k] = v
    else el.setAttribute(k, v === true ? '' : v)
  }
  const add = (n) => {
    if (n == null || n === false) return
    if (Array.isArray(n)) return n.forEach(add)
    el.append(n instanceof Node ? n : document.createTextNode(String(n)))
  }
  kids.forEach(add)
  return el
}

export const $ = (sel, root = document) => root.querySelector(sel)
export const clear = (el) => {
  el.replaceChildren()
  return el
}

/* ------------------------------------------------------------------ api */

export class AuthError extends Error {}

export async function api(method, url, body) {
  const init = { method, credentials: 'same-origin', headers: { 'X-Requested-With': 'admin' } }
  if (body instanceof FormData) init.body = body
  else if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }
  const res = await fetch(`/api/admin${url}`, init)
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && !url.startsWith('/login')) {
    window.dispatchEvent(new Event('admin:unauth'))
    throw new AuthError('session expired')
  }
  if (!res.ok) throw Object.assign(new Error(data.error || `request failed (${res.status})`), { data, status: res.status })
  return data
}

/* ---------------------------------------------------------------- toast */

let toasts
export function toast(msg, kind = '') {
  if (!toasts) document.body.append((toasts = h('div', { class: 'toasts', 'aria-live': 'polite' })))
  const ms = kind === 'err' ? 5500 : 2600
  const t = h('div', { class: `toast ${kind}`, style: { '--life': `${ms}ms` } }, h('span', null, msg), h('i', { class: 'bar' }))
  toasts.append(t)
  setTimeout(() => {
    t.classList.add('out')
    setTimeout(() => t.remove(), 220)
  }, ms)
}

/** Run an async action with consistent error toasts. Returns result or undefined on failure. */
export async function run(fn, okMsg) {
  try {
    const out = await fn()
    if (okMsg) toast(okMsg, 'ok')
    return out ?? true
  } catch (e) {
    if (!(e instanceof AuthError)) toast(e.message || 'Something went wrong', 'err')
  }
}

/* ---------------------------------------------------------------- modal */

export function modal({ title, body, actions = [], wide = false, onClose }) {
  const bg = h('div', { class: 'overlay-bg' })
  let closed = false
  const close = () => {
    if (closed) return
    closed = true
    document.removeEventListener('keydown', onKey)
    bg.classList.add('out')
    setTimeout(() => bg.remove(), 180)
    onClose?.()
  }
  const onKey = (e) => e.key === 'Escape' && close()
  const box = h(
    'div',
    { class: `modal${wide ? ' wide' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('header', null, h('h3', null, title), h('button', { class: 'btn icon', 'aria-label': 'Close', onclick: close }, '✕')),
    h('div', { class: 'content' }, body),
    actions.length ? h('footer', null, actions.map((a) => (typeof a === 'function' ? a(close) : a))) : null,
  )
  bg.append(box)
  bg.addEventListener('mousedown', (e) => e.target === bg && close())
  document.addEventListener('keydown', onKey)
  document.body.append(bg)
  return { close, el: box }
}

export const confirmBox = (message, { okText = 'Confirm', danger = false, title = 'Are you sure?' } = {}) =>
  new Promise((resolve) => {
    let done = false
    const finish = (v, close) => {
      done = true
      close()
      resolve(v)
    }
    modal({
      title,
      body: h('p', null, message),
      onClose: () => !done && resolve(false),
      actions: [
        (close) => h('button', { class: 'btn', onclick: () => finish(false, close) }, 'Cancel'),
        (close) => h('button', { class: `btn ${danger ? 'solid-danger' : 'primary'}`, onclick: () => finish(true, close) }, okText),
      ],
    })
  })

/* ------------------------------------------------------------- formatters */

export const bytes = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
export const when = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

export function reorder(list, from, to) {
  const next = [...list]
  next.splice(to, 0, next.splice(from, 1)[0])
  return next
}

/* ----------------------------------------------------------- form fields */

export function field(label, input, hint) {
  return h('label', { class: 'field' }, label, input, hint ? h('span', { class: 'hint' }, hint) : null)
}

export function textInput(value, onInput, { multiline = false, type = 'text', placeholder = '', rows = 3, max } = {}) {
  const el = h(multiline ? 'textarea' : 'input', { value: value ?? '', placeholder, maxlength: max, ...(multiline ? { rows } : { type }) })
  el.addEventListener('input', () => onInput(el.value))
  return el
}

export function toggle(checked, onChange, label) {
  const input = h('input', { type: 'checkbox', checked: !!checked, 'aria-label': label })
  input.addEventListener('change', () => onChange(input.checked))
  return h('span', { class: 'toggle' }, input, h('span'))
}

export function draftForm(fields, { heading, label, hasChanges, saveDraft, resetDraft, successMessage }) {
  const save = h('button', { type: 'submit', class: 'btn primary' }, label)
  const cancel = h('button', { type: 'button', class: 'btn' }, 'Cancel')
  const actions = h('div', { class: 'sticky-save draft-actions', hidden: true }, cancel, save)
  const form = h('form', null, fields, actions)
  heading.tabIndex = -1

  const sync = () => { actions.hidden = !hasChanges() }
  const finish = () => {
    sync()
    heading.focus({ preventScroll: true })
  }

  cancel.addEventListener('click', () => {
    resetDraft()
    finish()
  })
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (save.disabled || !hasChanges()) return

    busy(save, true)
    cancel.disabled = true
    fields.inert = true
    const saved = await run(saveDraft, successMessage)
    fields.inert = false
    cancel.disabled = false
    busy(save, false)

    sync()
    if (form.isConnected && document.activeElement === document.body) {
      (saved ? heading : save).focus({ preventScroll: true })
    }
  })

  return { form, sync }
}

const HEX = /^#[0-9a-f]{6}$/i
export const isHex = (v) => HEX.test(v)

/** Color picker (native palette) + hex code input, kept in sync. */
export function colorField(value, onChange) {
  const pick = h('input', { type: 'color', value: isHex(value) ? value : '#000000', 'aria-label': 'Pick color' })
  const code = h('input', { type: 'text', value: value ?? '', maxlength: 7, 'aria-label': 'Hex code', spellcheck: 'false' })
  const wrap = h('div', { class: 'row' }, pick, code)
  pick.addEventListener('input', () => {
    code.value = pick.value.toUpperCase()
    onChange(code.value)
  })
  code.addEventListener('input', () => {
    let v = code.value.trim()
    if (v && !v.startsWith('#')) v = `#${v}`
    if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + [...v.slice(1)].map((c) => c + c).join('')
    const ok = isHex(v)
    ;(code.closest('.role') || wrap).classList.toggle('bad', !ok)
    if (ok) {
      pick.value = v
      onChange(v.toUpperCase())
    }
  })
  return Object.assign(wrap, {
    set(v) {
      pick.value = isHex(v) ? v : '#000000'
      code.value = v
      ;(code.closest('.role') || wrap).classList.remove('bad')
    },
    pick,
    code,
  })
}

/* ---------------------------------------------------------------- motion */

/** Spinner + disabled state for async buttons. */
export function busy(btn, on) {
  btn.disabled = on
  btn.classList.toggle('busy', on)
}

/** Stagger the entrance of the main blocks of a freshly rendered view. */
export function stagger(root) {
  const items = root.querySelectorAll('.page-head, .tabs, .card, .drop, .msg, .media-item, .empty, .split > *')
  let i = 0
  items.forEach((el) => {
    el.style.setProperty('--i', Math.min(i++, 14))
    el.classList.add('enter')
  })
}

/** Animate a leading integer inside an element's text (e.g. "11/11" or "3"). */
export function countUp(el, ms = 800) {
  const m = el.textContent.match(/^(\d+)(.*)$/)
  if (!m || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const end = Number(m[1])
  const rest = m[2]
  const t0 = performance.now()
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / ms)
    el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + rest
    if (k < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

/* -------------------------------------------------------------- dropdown */

const NS = 'http://www.w3.org/2000/svg'
export function svgIcon(d, size = 16) {
  const s = document.createElementNS(NS, 'svg')
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v)
  const p = document.createElementNS(NS, 'path')
  p.setAttribute('d', d)
  s.append(p)
  return s
}

/**
 * Custom select. options: [{ value, label }]. Keyboard: arrows, Home/End, Enter/Space, Esc, type-ahead.
 * Returns the root element; root.set(value) updates it programmatically.
 */
export function dropdown({ options, value, onChange, label = 'Select' }) {
  let current = options.findIndex((o) => o.value === value)
  if (current < 0) current = 0
  let active = current
  let typed = ''
  let typedTimer
  const uid = 'dd' + Math.random().toString(36).slice(2, 7)

  const text = h('span', { class: 'dd-label' }, options[current]?.label)
  const btn = h('button', { type: 'button', class: 'dd-btn', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': label, 'aria-controls': uid }, text, h('span', { class: 'dd-chev' }, svgIcon('M6 9l6 6 6-6')))
  const items = options.map((o, i) =>
    h('li', { role: 'option', class: 'dd-item', id: uid + i, style: { '--n': i }, 'aria-selected': String(i === current), onclick: () => choose(i), onmousemove: () => setActive(i) }, h('span', null, o.label), h('span', { class: 'dd-check' }, svgIcon('M5 12l5 5 9-10', 15))),
  )
  const list = h('ul', { class: 'dd-list', role: 'listbox', id: uid, tabindex: '-1' }, items)
  const root = h('div', { class: 'dd' }, btn, list)

  const setActive = (i) => {
    active = Math.max(0, Math.min(options.length - 1, i))
    items.forEach((li, k) => li.classList.toggle('active', k === active))
    btn.setAttribute('aria-activedescendant', uid + active)
    items[active].scrollIntoView({ block: 'nearest' })
  }
  const outside = (e) => !root.contains(e.target) && close()
  const open = () => {
    if (root.classList.contains('open')) return
    const r = btn.getBoundingClientRect()
    root.classList.toggle('up', innerHeight - r.bottom < Math.min(280, options.length * 40 + 20) && r.top > innerHeight - r.bottom)
    root.classList.add('open')
    btn.setAttribute('aria-expanded', 'true')
    setActive(current)
    document.addEventListener('pointerdown', outside)
  }
  function close() {
    root.classList.remove('open')
    btn.setAttribute('aria-expanded', 'false')
    document.removeEventListener('pointerdown', outside)
  }
  function choose(i) {
    const changed = i !== current
    current = i
    text.textContent = options[i].label
    items.forEach((li, k) => li.setAttribute('aria-selected', String(k === i)))
    close()
    btn.focus({ preventScroll: true })
    if (changed) onChange(options[i].value)
  }

  btn.addEventListener('click', () => (root.classList.contains('open') ? close() : open()))
  btn.addEventListener('keydown', (e) => {
    const isOpen = root.classList.contains('open')
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      if (!isOpen) return open()
      setActive(active + (e.key === 'ArrowDown' ? 1 : -1))
    } else if (e.key === 'Home' || e.key === 'End') {
      if (!isOpen) return
      e.preventDefault()
      setActive(e.key === 'Home' ? 0 : options.length - 1)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      isOpen ? choose(active) : open()
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault()
      e.stopPropagation()
      close()
    } else if (e.key === 'Tab') close()
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      typed += e.key.toLowerCase()
      clearTimeout(typedTimer)
      typedTimer = setTimeout(() => (typed = ''), 600)
      const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(typed))
      if (hit >= 0) (open(), setActive(hit))
    }
  })
  return Object.assign(root, {
    set(v) {
      const i = options.findIndex((o) => o.value === v)
      if (i < 0) return
      current = i
      text.textContent = options[i].label
      items.forEach((li, k) => li.setAttribute('aria-selected', String(k === i)))
    },
  })
}

/* ------------------------------------------------------------ FLIP reorder */

const keyIds = new WeakMap()
let keySeq = 0
/** Stable key for an object, for data-key attributes. */
export const keyOf = (o) => {
  if (!keyIds.has(o)) keyIds.set(o, 'k' + ++keySeq)
  return keyIds.get(o)
}

/**
 * FLIP animation: measure [data-key] items, run `change()` (which re-renders), then animate
 * every item from its old position to the new one. Keyboard focus is restored to the same button.
 */
export function flip(root, change, { duration = 460 } = {}) {
  const first = new Map()
  root.querySelectorAll('[data-key]').forEach((el) => first.set(el.dataset.key, el.getBoundingClientRect()))
  const a = document.activeElement
  const owner = a && root.contains(a) ? a.closest('[data-key]') : null
  const focus = owner ? { key: owner.dataset.key, n: [...owner.querySelectorAll('button')].indexOf(a) } : null

  change()

  root.querySelectorAll('[data-key]').forEach((el) => {
    if (focus && el.dataset.key === focus.key && focus.n >= 0) {
      const bs = [...el.querySelectorAll('button')]
      const t = bs[focus.n]
      ;(t && !t.disabled ? t : bs[focus.n === 0 ? 1 : focus.n - 1])?.focus({ preventScroll: true })
    }
    const f = first.get(el.dataset.key)
    if (!f || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const l = el.getBoundingClientRect()
    const dx = f.left - l.left
    const dy = f.top - l.top
    if (!dx && !dy) return
    el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
    el.classList.remove('moved')
    void el.offsetWidth
    el.classList.add('moved')
    setTimeout(() => el.classList.remove('moved'), 900)
  })
}
